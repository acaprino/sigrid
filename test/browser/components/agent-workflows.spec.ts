// Per-component Playwright E2E suite for Batch 8B agent workflow assemblies & components:
// `AgentSteering`, `AgentTrail` (folding >6 substeps, Approve, decline-only & Escape focus guard),
// `AgentHandoff` (copy resume command, lost-item explain + restore, forward-only assign moving focus to Verifier),
// `TraceWaterfall` (WAI-ARIA tree navigation, details dialog, aligned scale/tracks, Slowest jump, Italian localization),
// `Reasoning`, `ToolCall`, `ToolCallCard`, `ToolCallGroup`, and `PermissionRequest`.
// Supersedes all UI assertions for these components from `test/agent-patterns.test.tsx`.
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
import { expectHeldPress } from '../helpers/press'

const MOD = process.platform === 'darwin' ? 'Meta' : 'Control'

type ClipboardSpyState = {
  writes: string[]
}

/** Stubs `navigator.clipboard.writeText` before page load so headless Chromium never blocks on permission prompts. */
async function installClipboardSpy(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const spy: ClipboardSpyState = { writes: [] }
    ;(window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy = spy
    const mockClipboard = {
      writeText: async (text: string) => {
        spy.writes.push(text)
      },
      readText: async () => spy.writes[spy.writes.length - 1] ?? '',
    }
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      get: () => mockClipboard,
    })
  })
}

async function getClipboardWrites(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const spy = (window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy
    if (!spy) throw new Error('Call installClipboardSpy(page) before openBench(page, ...)')
    return [...spy.writes]
  })
}

async function clearClipboardWrites(page: Page): Promise<void> {
  await page.evaluate(() => {
    const spy = (window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy
    if (spy) spy.writes = []
  })
}

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/** Verifies 44px touch height on non-button `TraceWaterfall` treeitem rows on coarse pointers. */
async function expectTreeItemTouchHeights(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    for (const el of node.querySelectorAll<HTMLElement>('[role="treeitem"]')) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      if (rect.height < min - 0.5) {
        issues.push(`${el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName} (${Math.round(rect.width)}x${Math.round(rect.height)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Treeitem touch targets shorter than ${minPx}px`).toEqual([])
}

test('Agent details open in place after a press and remain immediate for keys and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'agent-workflows', { motion: 'premium' })
  const transitions = await stage.evaluateHandle((root) => {
    const seen = new Set<string>()
    root.addEventListener('transitionrun', (event) => {
      if (event instanceof TransitionEvent && event.target instanceof HTMLElement && event.target.hasAttribute('data-reveal')) {
        seen.add(`${event.target.dataset.slot}:${event.propertyName}`)
      }
    })
    return seen
  })
  const trail = stage.getByTestId('agent-trail-primary')
  const toggle = trail.locator('[data-slot="agent-trail-toggle"]')
  const substeps = trail.locator('[data-slot="agent-trail-substeps"]')
  await expect(substeps).not.toHaveAttribute('data-reveal')
  await toggle.click()
  await expect(substeps).toHaveAttribute('inert', '')
  await expect(substeps).toBeHidden()
  await toggle.press('Enter')
  await expect(substeps).toBeVisible()
  await expect(substeps).not.toHaveAttribute('data-reveal')

  // The answers of a waiting step open in place after a press, and at once from the keyboard.
  const needsYou = trail.locator('[data-slot="agent-trail-needs-you"]')
  const approval = trail.locator('[data-slot="agent-trail-approval"]')
  await needsYou.click()
  await expect(approval).toHaveAttribute('data-reveal', '')
  await page.keyboard.press('Escape')
  await expect(approval).toHaveCount(0)
  await needsYou.press('Enter')
  await expect(approval).toBeVisible()
  await expect(approval).not.toHaveAttribute('data-reveal')
  await page.keyboard.press('Escape')
  await expect(approval).toHaveCount(0)

  const lost = stage.locator('[data-slot="agent-handoff-lost-trigger"]')
  await lost.click()
  await expect(stage.getByText('Context limit', { exact: true })).toBeVisible()
  const row = stage.getByTestId('trace-waterfall-en').getByRole('treeitem').first()
  await row.getByRole('button').click()
  await expect(row).toHaveAttribute('aria-expanded', 'false')
  await row.press('ArrowRight')
  await expect(row).toHaveAttribute('aria-expanded', 'true')

  await setBenchState(page, { motion: 'calm' })
  const group = stage.getByTestId('tool-call-group-host')
  await group.locator('[data-slot="tool-call-group-head"]').click()
  await expect(group.getByText('Exit 1', { exact: true })).toBeVisible()
  await expect(group.locator('[data-slot="tool-call-card-body"]').last()).not.toHaveAttribute('data-reveal')
  const card = stage.getByTestId('tool-call-cards-standalone').locator('[data-slot="tool-call-card"]').first()
  const head = card.locator('[data-slot="tool-call-card-head"]')
  const body = card.locator('[data-slot="tool-call-card-body"]')
  await head.click()
  await card.getByRole('button', { name: 'Show all', exact: true }).click()
  await expect.poll(() => transitions.evaluate((seen) => [...seen])).toEqual(expect.arrayContaining([
    'agent-trail-substeps:opacity', 'agent-trail-approval:opacity', 'agent-handoff-lost-detail:opacity', 'tool-call-group-list:opacity',
    'tool-call-card-body:opacity', 'tool-call-card-code:max-height',
  ]))
  await head.press('Space')
  await expect(head).toBeFocused()
  await expect(body).toBeHidden()
  await expect(body).not.toHaveAttribute('data-reveal')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await head.click()
  await expect(body).toBeVisible()
  await expect(body).not.toHaveAttribute('data-reveal')
  assertNoErrors()
})

test('AgentSteering, AgentTrail, AgentHandoff, TraceWaterfall, Reasoning, ToolCall, ToolCallCard, ToolCallGroup and PermissionRequest behavior, resizing and RTL', async ({ page }) => {
  // Nine parts in one page: about a minute in WebKit on CI, all of it spent on the steps.
  test.slow()
  await installClipboardSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'agent-workflows')
  const telemetry = stage.getByTestId('agent-workflows-telemetry')

  // Strictly one h1 per view.
  await expect(stage.locator('h1')).toHaveCount(1)

  const steeringSection = stage.getByTestId('agent-steering-section')
  const trailPrimary = stage.getByTestId('agent-trail-primary')
  const trailDeclineOnly = stage.getByTestId('agent-trail-decline-only')
  const handoffSection = stage.getByTestId('agent-handoff-section')
  const traceEnSection = stage.getByTestId('trace-waterfall-en')
  const traceItSection = stage.getByTestId('trace-waterfall-it')
  const reasoningHost = stage.getByTestId('reasoning-host')
  const toolCallsInline = stage.getByTestId('tool-calls-inline')
  const toolCallGroupHost = stage.getByTestId('tool-call-group-host')
  const toolCallCardsStandalone = stage.getByTestId('tool-call-cards-standalone')
  const permSection = stage.getByTestId('permission-request-section')

  await test.step('AgentSteering supports draft editing, queuing, applying now, removing notes, pause/resume, step failure retry and done state', async () => {
    const steering = steeringSection.locator('[data-slot="agent-steering"]')
    const stateLine = steering.locator('[data-slot="agent-steering-state"]')
    const pauseBtn = steering.locator('[data-slot="agent-steering-pause"]')
    const said = steering.locator('[data-slot="agent-steering-said"]')
    const field = steering.getByRole('textbox', { name: 'Steer the agent', exact: true })
    const queueList = steering.getByRole('list', { name: 'Waiting for the next step', exact: true })

    await expect(steering).toHaveAttribute('data-status', 'running')
    await expect(stateLine).toContainText('Codex · 1m 20s · running')
    await expect(stateLine.locator('[data-slot="dot"]')).toBeVisible()
    // The animated icon sits beside the word, on its middle, with the gap of any other button.
    const pauseLayout = await pauseBtn.evaluate((button) => {
      const icon = button.querySelector('[data-slot="agent-steering-pause-icon"]')!.getBoundingClientRect()
      const words = document.createRange()
      words.selectNodeContents(button.querySelector('.grid > :not([aria-hidden])')!)
      const label = words.getBoundingClientRect()
      return { gap: label.left - icon.right, offset: Math.abs((label.top + label.bottom) / 2 - (icon.top + icon.bottom) / 2) }
    })
    expect(pauseLayout.gap).toBeGreaterThanOrEqual(6)
    expect(pauseLayout.offset).toBeLessThanOrEqual(1.5)
    await expect(queueList.getByText('Update changelog', { exact: true })).toBeVisible()
    await expect(steering.locator('[data-slot="agent-steering-notes"]').getByText(/Keep existing exports/)).toBeVisible()

    // Type, edit draft text, verify maxLength counter, and queue with Enter.
    await field.click()
    await page.keyboard.type('Skip legacy snaps')
    await expect(steering.locator('[data-slot="prompt-input-count"]')).toHaveCount(0)
    await field.fill('n'.repeat(96))
    await expect(steering.locator('[data-slot="prompt-input-count"]')).toHaveText('96/120')
    await expect(steering.locator('[data-slot="prompt-input-row"]')).toHaveCSS('border-top-width', '1px')
    await field.fill('Keep strict types')
    await expect(field).toHaveValue('Keep strict types')
    await page.keyboard.press('Enter')

    await expect(field).toHaveValue('')
    await expect(field).toBeFocused()
    await expect(queueList.getByText('Keep strict types', { exact: true })).toBeVisible()
    await expect(said).toHaveText('Queued for the next step')
    await expect(telemetry).toContainText('steer:running:q2:n1:r0')

    // Apply a new note immediately with Ctrl+Enter (Cmd+Enter on macOS).
    await field.fill('Check aria labels')
    await page.keyboard.press(`${MOD}+Enter`)
    await expect(field).toHaveValue('')
    await expect(steering.locator('[data-slot="agent-steering-notes"]').getByText(/Check aria labels/)).toBeVisible()
    await expect(said).toHaveText('A note was taken by the step Apply patches')
    await expect(telemetry).toContainText('steer:running:q2:n2:r0')

    // Apply a waiting queued note immediately via its row `Now` button.
    await queueList.getByRole('button', { name: 'Apply now: Keep strict types', exact: true }).click()
    await expect(queueList.getByText('Keep strict types', { exact: true })).toHaveCount(0)
    await expect(steering.locator('[data-slot="agent-steering-notes"]').getByText(/Keep strict types/)).toBeVisible()
    await expect(said).toHaveText('A note was taken by the step Apply patches')
    await expect(telemetry).toContainText('steer:running:q1:n3:r0')

    // Remove a waiting note from the queue, queue another, let the step take it, then keep one queued for sweep.
    await queueList.getByRole('button', { name: 'Remove: Update changelog', exact: true }).click()
    await expect(steering.locator('[data-slot="agent-steering-queue"]')).toHaveCount(0)
    await expect(said).toHaveText('Removed from the queue')
    await expect(telemetry).toContainText('steer:running:q0:n3:r0')

    await field.fill('Prefer pure helpers')
    await steering.getByRole('button', { name: 'Queue for the next step', exact: true }).click()
    await expect(queueList.getByText('Prefer pure helpers', { exact: true })).toBeVisible()
    await steeringSection.getByRole('button', { name: 'Take queued notes', exact: true }).click()
    await expect(steering.locator('[data-slot="agent-steering-notes"]').getByText(/Prefer pure helpers/)).toBeVisible()
    await expect(said).toHaveText('A note was taken by the step Apply patches')
    await expect(telemetry).toContainText('steer:running:q0:n4:r0')

    await field.fill('Verify RTL spacing')
    await steering.getByRole('button', { name: 'Queue for the next step', exact: true }).click()
    await expect(queueList.getByText('Verify RTL spacing', { exact: true })).toBeVisible()

    // Pause and Resume keep the same button position and width (R14), so the title keeps its room, and update state line & dot.
    const pauseBoxBefore = await requireBox(pauseBtn)
    await pauseBtn.click()
    await expect(steering).toHaveAttribute('data-status', 'paused')
    await expect(pauseBtn).toHaveAccessibleName('Resume')
    await expect(stateLine).toContainText('Codex · 1m 20s · paused')
    await expect(stateLine.locator('[data-slot="dot"]')).toHaveCount(0)
    const pauseBoxAfter = await requireBox(pauseBtn)
    expect(Math.abs(pauseBoxAfter.y - pauseBoxBefore.y)).toBeLessThanOrEqual(2)
    expect(pauseBoxAfter.width).toBeCloseTo(pauseBoxBefore.width, 0)

    await pauseBtn.click()
    await expect(steering).toHaveAttribute('data-status', 'running')
    await expect(pauseBtn).toHaveAccessibleName('Pause')
    await expect(stateLine.locator('[data-slot="dot"]')).toBeVisible()

    // Simulate step failure -> `Retry from here` restores running state and invokes onRetry.
    await steeringSection.getByRole('button', { name: 'Fail active step', exact: true }).click()
    const retryStepBtn = steering.getByRole('button', { name: 'Retry from here', exact: true })
    await expect(retryStepBtn).toBeVisible()
    await retryStepBtn.click()
    await expect(retryStepBtn).toHaveCount(0)
    await expect(steering.locator('[data-slot="step"][data-state="running"]')).toHaveCount(1)
    await expect(telemetry).toContainText('steer:running:q1:n4:r1')

    // Finish run disables PromptInput and exposes Pause as aria-disabled with disabledReason; then restart for sweep.
    await steeringSection.getByRole('button', { name: 'Finish run', exact: true }).click()
    await expect(steering).toHaveAttribute('data-status', 'done')
    await expect(field).toBeDisabled()
    await expect(pauseBtn).toHaveAttribute('aria-disabled', 'true')
    await steeringSection.getByRole('button', { name: 'Restart run', exact: true }).click()
    await expect(steering).toHaveAttribute('data-status', 'running')
    await expect(field).toBeEnabled()
  })

  await test.step('AgentTrail folds >6 substeps, expands/collapses, runs Approve & Escape focus restore, and guards decline-only Escape', async () => {
    const primaryRegion = trailPrimary.getByRole('region', { name: 'Harmonize', exact: true })
    await expect(primaryRegion.getByLabel('1 of 4 steps done', { exact: true })).toBeVisible()

    // >6 substeps fold to 5 around the running substep with `+1 earlier` and `+1 more`.
    await expect(primaryRegion.locator('[data-slot="agent-trail-substep"]')).toHaveCount(5)
    await expect(primaryRegion.getByRole('button', { name: '+1 earlier', exact: true })).toBeVisible()
    const moreBtn = primaryRegion.getByRole('button', { name: '+1 more', exact: true })
    await expect(moreBtn).toBeVisible()
    await expect(primaryRegion.getByText('Action 7', { exact: true })).toHaveCount(0)

    await moreBtn.click()
    await expect(primaryRegion.locator('[data-slot="agent-trail-substep"]')).toHaveCount(7)
    await expect(primaryRegion.getByText('Action 1', { exact: true })).toBeVisible()
    await expect(primaryRegion.getByText('Action 7', { exact: true })).toBeVisible()
    const fewerBtn = primaryRegion.getByRole('button', { name: 'Show fewer', exact: true })
    await expect(fewerBtn).toBeVisible()

    await fewerBtn.click()
    await expect(primaryRegion.locator('[data-slot="agent-trail-substep"]')).toHaveCount(5)
    await expect(primaryRegion.getByRole('button', { name: '+1 earlier', exact: true })).toBeVisible()

    // Toggle step disclosure closed and back open.
    const applyToggle = primaryRegion.locator('[data-slot="agent-trail-toggle"]')
    await expect(applyToggle).toHaveAttribute('aria-expanded', 'true')
    await expectHeldPress(applyToggle)
    // The fill of the head and its focus ring stop short of the words at the end of the row.
    const applyMeta = applyToggle.locator('xpath=following-sibling::*[@data-slot="agent-trail-meta"]')
    const [headBox, metaBox] = [await requireBox(applyToggle), await requireBox(applyMeta)]
    expect(metaBox.x - headBox.x - headBox.width).toBeGreaterThanOrEqual(7.9)
    await applyToggle.click()
    await expect(applyToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(primaryRegion.locator('[data-slot="agent-trail-substeps"]')).toBeHidden()
    await applyToggle.click()
    await expect(applyToggle).toHaveAttribute('aria-expanded', 'true')

    // Approval gate: open focuses `Approve`, Escape closes and returns focus to `Needs you`, then Approve commits.
    const needsYou = primaryRegion.getByRole('button', { name: 'Needs you', exact: true })
    await needsYou.click()
    const approveBtn = primaryRegion.getByRole('button', { name: 'Approve', exact: true })
    await expect(approveBtn).toBeVisible()
    await expect(primaryRegion.getByText('Write 2 files?', { exact: true })).toBeVisible()
    await expect(approveBtn).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(approveBtn).toHaveCount(0)
    await expect(needsYou).toBeFocused()

    await needsYou.click()
    await expect(approveBtn).toBeFocused()
    await approveBtn.click()
    await expect(approveBtn).toHaveCount(0)
    await expect(primaryRegion).toBeFocused()
    await expect(primaryRegion.getByLabel('2 of 4 steps done', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('trail:st3:none:rev0')

    // Decline-only AgentTrail: opening focuses `Decline`, unrelated Escape leaves panel open & focus intact,
    // Escape on `Decline` returns focus to `Needs you`, and clicking `Decline` moves focus to `Review` region.
    const reviewRegion = trailDeclineOnly.getByRole('region', { name: 'Review', exact: true })
    const otherAction = trailDeclineOnly.getByRole('button', { name: 'Other action', exact: true })
    const reviewTrigger = reviewRegion.getByRole('button', { name: 'Needs you', exact: true })

    await reviewTrigger.click()
    const declineBtn = reviewRegion.getByRole('button', { name: 'Decline', exact: true })
    await expect(declineBtn).toBeVisible()
    await expect(reviewRegion.getByRole('button', { name: 'Approve', exact: true })).toHaveCount(0)
    await expect(declineBtn).toBeFocused()

    await otherAction.focus()
    await expect(otherAction).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(otherAction).toBeFocused()
    await expect(declineBtn).toBeVisible()

    await declineBtn.focus()
    await expect(declineBtn).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(declineBtn).toHaveCount(0)
    await expect(reviewTrigger).toBeFocused()

    await reviewTrigger.click()
    await expect(declineBtn).toBeFocused()
    await declineBtn.click()
    await expect(declineBtn).toHaveCount(0)
    await expect(reviewRegion).toBeFocused()
    await expect(telemetry).toContainText('trail:st3:none:rev1')
  })

  await test.step('AgentHandoff copies resume command, expands/restores lost item, cancels on Escape, and assigns forward-only to Verifier', async () => {
    const handoffRegion = handoffSection.getByRole('region', { name: 'Agent handoff', exact: true })
    const handoffCard = handoffRegion.locator('[data-slot="agent-handoff-card"]')

    // Wide desktop renders horizontal relay arrows; narrow stacks vertically.
    await expect(handoffRegion.locator('[data-slot="agent-handoff-arrow-wide"]').first()).toBeVisible()
    await expect(handoffRegion.locator('[data-slot="agent-handoff-arrow-narrow"]').first()).toBeHidden()
    await expect(handoffRegion.getByText('Up next', { exact: true })).toBeVisible()

    // Collapsed preview prioritizes the lost item (`raw logs`) among 3 visible rows and offers `Show all (4)`.
    await expect(handoffCard.locator('[data-slot="agent-handoff-item"]')).toHaveCount(3)
    const showAllBtn = handoffCard.getByRole('button', { name: 'Show all (4)', exact: true })
    await showAllBtn.click()
    await expect(handoffCard.locator('[data-slot="agent-handoff-item"]')).toHaveCount(4)
    await expect(handoffCard.getByText('ADR-09', { exact: true })).toBeVisible()
    await expect(handoffCard.getByRole('button', { name: 'Show fewer', exact: true })).toBeVisible()

    // Copy resume command writes exact shell command to clipboard.
    await clearClipboardWrites(page)
    await handoffCard.getByRole('button', { name: 'Copy command', exact: true }).click()
    await expect.poll(() => getClipboardWrites(page)).toEqual(['codex resume sess_42'])

    // Lost item expands explanation (`Context limit`) and `Add back raw logs` restores it cleanly.
    const lostTrigger = handoffCard.locator('[data-slot="agent-handoff-lost-trigger"]')
    await expect(lostTrigger).toHaveAttribute('aria-expanded', 'false')
    await expectHeldPress(lostTrigger)
    await lostTrigger.click()
    await expect(lostTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(handoffCard.getByText('Context limit', { exact: true })).toBeVisible()
    await handoffCard.getByRole('button', { name: 'Add back raw logs', exact: true }).click()
    await expect(handoffCard.getByText('4 passed', { exact: true })).toBeVisible()
    await expect(handoffCard.getByText('1 left behind', { exact: true })).toHaveCount(0)
    await expect(handoffRegion.locator('[data-slot="agent-handoff-sr"]')).toHaveText('Added back raw logs')
    await expect(telemetry).toContainText('handoff:i4:none')

    // Forward-only pickup: Claude Code and Codex are never eligible; Escape cancels & restores focus;
    // confirming `Pass to Verifier` invokes onAssign and moves focus to the `Verifier` article.
    const assignBtn = handoffCard.getByRole('button', { name: 'Pass Session #42 to a later agent', exact: true })
    const assignWidth = (await requireBox(assignBtn)).width
    await assignBtn.click()
    // Picked up, the button says how to put it down in the same room.
    expect((await requireBox(handoffCard.getByRole('button', { name: 'Cancel pass', exact: true }))).width).toBeCloseTo(assignWidth, 0)
    await expect(handoffRegion.getByRole('button', { name: 'Pass to Claude Code', exact: true })).toHaveCount(0)
    await expect(handoffRegion.getByRole('button', { name: 'Pass to Codex', exact: true })).toHaveCount(0)
    const passVerifier = handoffRegion.getByRole('button', { name: 'Pass to Verifier', exact: true })
    await expect(passVerifier).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(passVerifier).toHaveCount(0)
    await expect(assignBtn).toBeFocused()

    await assignBtn.click()
    await passVerifier.focus()
    await expect(passVerifier).toBeFocused()
    await passVerifier.click()

    const verifierArticle = handoffRegion.getByRole('article', { name: 'Verifier', exact: true })
    await expect(verifierArticle).toBeFocused()
    await expect(verifierArticle.getByText('Session #42', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('handoff:i4:t1->verifier')
  })

  await test.step('TraceWaterfall aligns scale/tracks, handles WAI-ARIA tree navigation, details dialog, Slowest jump and Italian WordsProvider', async () => {
    const enWaterfall = traceEnSection.locator('[data-slot="trace-waterfall"]')
    const enTree = enWaterfall.getByRole('tree', { name: 'Trace', exact: true })
    const enRows = enTree.getByRole('treeitem')

    // Summary bar rollups & slowest badge.
    await expect(enRows).toHaveCount(5)
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-summary"]')).toContainText('Done')
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-summary"]')).toContainText('8.4s')
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-summary"]')).toContainText('1,700 tok')
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-summary"]')).toContainText('$0.042')
    await expect(enWaterfall.getByText('Slowest', { exact: true })).toBeVisible()

    // Scale column aligns strictly with every row's timeline track on wide desktop.
    const scaleBox = await requireBox(enWaterfall.locator('[data-slot="trace-waterfall-scale"]'))
    const trackMetrics = await enWaterfall.locator('[data-slot="trace-waterfall-track"]').evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect()
        return { left: r.left, width: r.width }
      }),
    )
    expect(trackMetrics.length).toBe(5)
    for (const metric of trackMetrics) {
      expect(Math.abs(metric.left - scaleBox.x)).toBeLessThanOrEqual(1.5)
      expect(Math.abs(metric.width - scaleBox.width)).toBeLessThanOrEqual(1.5)
    }

    // A row answers a held press. A press on its arrow lights the arrow alone, and one just outside it is still its own.
    await expectHeldPress(enRows.nth(1))
    const arrow = enRows.nth(0).getByRole('button')
    await expectHeldPress(arrow)
    const arrowBox = await requireBox(arrow)
    await page.mouse.move(arrowBox.x - 3, arrowBox.y + arrowBox.height / 2)
    const rowFill = () => enRows.nth(0).evaluate((el) => getComputedStyle(el).backgroundColor)
    const rowHovered = await rowFill()
    await page.mouse.down()
    expect(await rowFill()).toBe(rowHovered)
    await page.mouse.up()
    await expect(enRows).toHaveCount(1)
    await arrow.click()
    await expect(enRows).toHaveCount(5)
    await page.mouse.move(0, 0)

    // WAI-ARIA tree keyboarding: ArrowLeft collapses root (drawing 4 child-marks), ArrowRight re-expands,
    // ArrowDown moves to Plan, Enter opens its details dialog with Input/Output & Copy, Escape closes & restores focus.
    await enRows.nth(0).focus()
    await expect(enRows.nth(0)).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(enRows).toHaveCount(1)
    await expect(enRows.nth(0)).toHaveAttribute('aria-expanded', 'false')
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-child-mark"]')).toHaveCount(4)

    await page.keyboard.press('ArrowRight')
    await expect(enRows).toHaveCount(5)
    await expect(enRows.nth(0)).toHaveAttribute('aria-expanded', 'true')
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-child-mark"]')).toHaveCount(0)

    await page.keyboard.press('ArrowDown')
    await expect(enRows.nth(1)).toBeFocused()
    await page.keyboard.press('Enter')

    const planDialog = page.getByRole('dialog', { name: 'Plan', exact: true })
    await expect(planDialog).toBeVisible()
    await expect(planDialog.getByText('Prompt A', { exact: true })).toBeVisible()
    await expect(planDialog.getByText('Plan B', { exact: true })).toBeVisible()
    await expect(planDialog.getByRole('definition').filter({ hasText: 'claude-4' })).toBeVisible()
    await expect(planDialog.getByText('$0.030', { exact: true })).toBeVisible()

    await clearClipboardWrites(page)
    await planDialog.getByRole('button', { name: 'Copy', exact: true }).first().click()
    await expect.poll(() => getClipboardWrites(page)).toEqual(['Prompt A'])

    await page.keyboard.press('Escape')
    await expect(planDialog).toBeHidden()
    await expect(enRows.nth(1)).toBeFocused()

    // Collapse Verifier, then jump directly to Slowest (`run_tests`) via controlled `openId` + expand.
    await page.keyboard.press('ArrowDown')
    await expect(enRows.nth(2)).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(enRows).toHaveCount(3)
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-child-mark"]')).toHaveCount(2)

    await traceEnSection.getByRole('button', { name: 'Inspect slowest', exact: true }).click()
    const slowestDialog = page.getByRole('dialog', { name: 'run_tests', exact: true })
    await expect(slowestDialog).toBeVisible()
    await expect(slowestDialog.getByText('Slowest', { exact: true })).toBeVisible()
    await expect(slowestDialog.getByText('npm test', { exact: true })).toBeVisible()
    await expect(slowestDialog.getByText('12 passed', { exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(slowestDialog).toBeHidden()
    // After modal dialog closes and restores background ARIA tree, Verifier stays auto-expanded with all 5 spans visible.
    await expect(enRows).toHaveCount(5)

    // Italian WordsProvider localization (`Traccia`, `Completata`, `Più lenta`, comma decimal `3,5s`, Italian dialog).
    const itRegion = traceItSection.getByRole('region', { name: 'Traccia', exact: true })
    await expect(itRegion).toBeVisible()
    await expect(itRegion.getByText('Completata', { exact: true })).toBeVisible()
    await expect(itRegion.getByText('Più lenta', { exact: true })).toBeVisible()
    await expect(itRegion.getByText('3,5s', { exact: true })).toBeVisible()

    const itTree = itRegion.getByRole('tree', { name: 'Traccia', exact: true })
    const itRows = itTree.getByRole('treeitem')
    await expect(itRows).toHaveCount(3)
    await itRows.nth(1).click()
    const itDialog = page.getByRole('dialog', { name: 'Plan', exact: true })
    await expect(itDialog).toBeVisible()
    await expect(itDialog.getByRole('term').filter({ hasText: 'Modello' })).toBeVisible()
    await expect(itDialog.getByText('Durata', { exact: true })).toBeVisible()
    await expect(itDialog.getByText('Ingresso', { exact: true })).toBeVisible()
    await expect(itDialog.getByText('Uscita', { exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(itDialog).toBeHidden()
  })

  await test.step('Reasoning, ToolCall, ToolCallGroup and ToolCallCard cover thinking transitions, all statuses, error auto-open, retry, copy and Show all cap', async () => {
    // Reasoning: open while busy (`Thinking`), auto-closes on finish (`Thought for 4 s`), manual toggle sticks.
    const reasoningRoot = reasoningHost.locator('[data-slot="reasoning"]')
    const reasoningTrigger = reasoningRoot.locator('[data-slot="disclosure-row"]')
    await expect(reasoningRoot).toHaveAttribute('data-busy', '')
    await expect(reasoningTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(reasoningTrigger).toContainText('Thinking')
    await expect(reasoningRoot.locator('strong')).toHaveText('cached')

    await reasoningHost.getByRole('button', { name: 'Finish thinking', exact: true }).click()
    await expect(reasoningRoot).not.toHaveAttribute('data-busy', /.*/)
    await expect(reasoningTrigger).toContainText('Thought for 4 s')
    await expect(reasoningTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(reasoningRoot.locator('[data-slot="disclosure-panel"]')).toBeHidden()

    await reasoningTrigger.click()
    await expect(reasoningTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(reasoningRoot.locator('strong')).toBeVisible()
    await reasoningTrigger.focus()
    await page.keyboard.press('Enter')
    await expect(reasoningTrigger).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('Space')
    await expect(reasoningTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(telemetry).toContainText('reason:false:3')

    // Inline ToolCall: success/error/running open their Input/Output blocks; pending without payload stays non-interactive.
    const searchCall = toolCallsInline.locator('[data-slot="tool-call"]').nth(0)
    const errorCall = toolCallsInline.locator('[data-slot="tool-call"]').nth(1)
    const runningCall = toolCallsInline.locator('[data-slot="tool-call"]').nth(2)
    const pendingCall = toolCallsInline.locator('[data-slot="tool-call"]').nth(3)

    await expect(searchCall).toHaveAttribute('data-status', 'success')
    await searchCall.locator('[data-slot="disclosure-row"]').click()
    await expect(searchCall.locator('[data-slot="tool-call-panel"]')).toBeVisible()
    await expect(searchCall.getByText('{"query":"tokens"}', { exact: true })).toBeVisible()

    await expect(errorCall).toHaveAttribute('data-status', 'error')
    const errorCallTrigger = errorCall.locator('[data-slot="disclosure-row"]')
    await errorCallTrigger.focus()
    await page.keyboard.press('Enter')
    await expect(errorCall.getByText('Error: missing token', { exact: true })).toBeVisible()

    await expect(runningCall).toHaveAttribute('data-status', 'running')
    await runningCall.locator('[data-slot="disclosure-row"]').click()
    await expect(runningCall.getByText('eslint src/', { exact: true })).toBeVisible()

    await expect(pendingCall).toHaveAttribute('data-status', 'pending')
    await expect(pendingCall.locator('[data-slot="tool-call-row"]')).toBeVisible()
    await expect(pendingCall.getByRole('button')).toHaveCount(0)

    // ToolCallGroup + ToolCallCard: group summary (`Used 2 tools` + `1 failed`), error card auto-opened,
    // Copy arguments writes JSON, Retry recovers to success & auto-closes error card.
    const groupTrigger = toolCallGroupHost.getByRole('button', { name: /Used 2 tools/ })
    await expect(groupTrigger).toContainText('1 failed')
    await expectHeldPress(groupTrigger)
    await groupTrigger.click()
    await expect(groupTrigger).toHaveAttribute('aria-expanded', 'true')

    const groupCards = toolCallGroupHost.locator('[data-slot="tool-call-card"]')
    const readCard = groupCards.nth(0)
    const cmdCard = groupCards.nth(1)
    await expect(readCard.locator('[data-slot="tool-call-card-head"]')).toHaveAttribute('aria-expanded', 'false')
    await expect(cmdCard.locator('[data-slot="tool-call-card-head"]')).toHaveAttribute('aria-expanded', 'true')
    await expect(cmdCard.getByText('Exit 1', { exact: true })).toBeVisible()

    await clearClipboardWrites(page)
    await cmdCard.getByRole('button', { name: 'Copy arguments', exact: true }).click()
    const copiedArgs = await getClipboardWrites(page)
    expect(copiedArgs).toHaveLength(1)
    expect(copiedArgs[0]).toContain('"cmd": "test"')

    await cmdCard.getByRole('button', { name: 'Retry', exact: true }).click()
    await expect(cmdCard).toHaveAttribute('data-status', 'success')
    await expect(cmdCard.locator('[data-slot="tool-call-card-head"]')).toHaveAttribute('aria-expanded', 'false')
    await expect(groupTrigger).not.toContainText('failed')
    await expect(groupTrigger).toContainText('500ms')
    await expect(telemetry).toContainText('cmd:success:1')

    await expectHeldPress(readCard.locator('[data-slot="tool-call-card-head"]'))
    await readCard.locator('[data-slot="tool-call-card-head"]').click()
    await expect(readCard.locator('[data-slot="tool-call-card-body"]')).toBeVisible()
    await expect(readCard.getByLabel('Result', { exact: true })).toContainText('"lines": 10')

    // Standalone ToolCallCards: capped JSON result with Show all / Show less + Copy result, running, pending.
    const metricsCard = toolCallCardsStandalone.locator('[data-slot="tool-call-card"]').nth(0)
    const runningCard = toolCallCardsStandalone.locator('[data-slot="tool-call-card"]').nth(1)
    const pendingCard = toolCallCardsStandalone.locator('[data-slot="tool-call-card"]').nth(2)

    await metricsCard.locator('[data-slot="tool-call-card-head"]').click()
    const resultPre = metricsCard.getByLabel('Result', { exact: true })
    await expect(resultPre).toHaveAttribute('data-capped', '')
    const showAllResult = metricsCard.getByRole('button', { name: 'Show all', exact: true })
    await expect(showAllResult).toBeVisible()
    await showAllResult.click()
    await expect(resultPre).not.toHaveAttribute('data-capped', /.*/)
    const showLessResult = metricsCard.getByRole('button', { name: 'Show less', exact: true })
    await expect(showLessResult).toHaveAttribute('aria-expanded', 'true')
    await clearClipboardWrites(page)
    await metricsCard.getByRole('button', { name: 'Copy result', exact: true }).click()
    const copiedResult = await getClipboardWrites(page)
    expect(copiedResult).toHaveLength(1)
    expect(copiedResult[0]).toContain('"requests": 14820')
    await showLessResult.click()
    await expect(resultPre).toHaveAttribute('data-capped', '')

    await runningCard.locator('[data-slot="tool-call-card-head"]').click()
    await expect(runningCard.getByText('Waiting for result…', { exact: true })).toBeVisible()
    const timer = runningCard.locator('[data-slot="tool-call-card-status"] [dir="ltr"]')
    const elapsed = await timer.innerText()
    await expect(timer).not.toHaveText(elapsed)

    await pendingCard.locator('[data-slot="tool-call-card-head"]').click()
    await expect(pendingCard.getByText('No arguments or result.', { exact: true })).toBeVisible()
  })

  await test.step('PermissionRequest handles busy guard, scope selection via pointer & keyboard, Allow/Deny callbacks, focus return and Change', async () => {
    const card = permSection.locator('[data-slot="permission-request"]')
    const scopeGroup = card.getByRole('group', { name: 'How long the answer holds', exact: true })
    const allowBtn = card.getByRole('button', { name: 'Allow', exact: true })
    const denyBtn = card.getByRole('button', { name: 'Deny', exact: true })

    await expect(card).toHaveAttribute('data-state', 'asking')
    await expect(card.getByText(/Outbound network access/)).toBeVisible()
    await expect(card.getByText('registry.npmjs.org:443', { exact: true })).toBeVisible()
    await expect(scopeGroup.getByRole('button', { name: 'This time', exact: true })).toHaveAttribute('aria-pressed', 'true')

    // Busy allow locks Allow (`aria-busy`/`aria-disabled`), disables Deny and scope toggles.
    const busyToggle = permSection.getByRole('button', { name: 'Simulate allow busy', exact: true })
    await busyToggle.click()
    await expect(allowBtn).toHaveAttribute('aria-busy', 'true')
    await expect(allowBtn).toHaveAttribute('aria-disabled', 'true')
    await expect(denyBtn).toBeDisabled()
    await expect(scopeGroup.getByRole('button', { name: 'Session', exact: true })).toBeDisabled()
    await permSection.getByRole('button', { name: 'Clear permission busy', exact: true }).click()
    await expect(denyBtn).toBeEnabled()

    // Choose `Session` scope and click `Allow` -> decided line, status text, focus returns to card.
    const sessionScope = scopeGroup.getByRole('button', { name: 'Session', exact: true })
    await sessionScope.click()
    await expect(sessionScope).toHaveAttribute('aria-pressed', 'true')
    await allowBtn.click()
    await expect(card).toHaveAttribute('data-state', 'allowed')
    await expect(card.getByRole('status')).toHaveText('Allowed (Session)')
    await expect(card).toBeFocused()
    await expect(telemetry).toContainText('perm:session:allow:session')

    // Click `Change` -> back to asking state with focus on card.
    await card.getByRole('button', { name: 'Change', exact: true }).click()
    await expect(card).toHaveAttribute('data-state', 'asking')
    await expect(card).toBeFocused()

    // Keyboard scope switch to `Always`, then click `Deny`.
    const sessionAgain = scopeGroup.getByRole('button', { name: 'Session', exact: true })
    await sessionAgain.focus()
    const alwaysScope = scopeGroup.getByRole('button', { name: 'Always', exact: true })
    await page.keyboard.press('ArrowRight')
    // Space presses the button the arrow moved the focus to, once it is there.
    await expect(alwaysScope).toBeFocused()
    await page.keyboard.press('Space')
    await expect(alwaysScope).toHaveAttribute('aria-pressed', 'true')
    await denyBtn.click()
    await expect(card).toHaveAttribute('data-state', 'denied')
    await expect(card.getByRole('status')).toHaveText('Denied (Always)')
    await expect(telemetry).toContainText('perm:always:deny:always')

    // Return to asking state so scope ToggleGroup, Note, DescriptionList and buttons are covered by resize/RTL/audit.
    await card.getByRole('button', { name: 'Change', exact: true }).click()
    await expect(card).toHaveAttribute('data-state', 'asking')
  })

  await test.step('RTL mirrors TraceWaterfall arrows & indentation, narrow widths adapt cleanly across [720, 360, 240], and responsive sweep passes audit', async () => {
    const enWaterfall = traceEnSection.locator('[data-slot="trace-waterfall"]')
    const enRows = enWaterfall.getByRole('tree', { name: 'Trace', exact: true }).getByRole('treeitem')
    const permToggleGroup = permSection.locator('[data-slot="toggle-group"]')
    const handoffRegion = handoffSection.getByRole('region', { name: 'Agent handoff', exact: true })

    // Verify container-query adaptations at 720, 360 and 240px.
    await setStageWidth(page, 720)
    await expectNoHorizontalOverflow(stage)
    await expect(handoffRegion.locator('[data-slot="agent-handoff-arrow-narrow"]').first()).toBeVisible()

    await setStageWidth(page, 360)
    await expectNoHorizontalOverflow(stage)
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-axis"]')).toBeHidden()
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-detail"]').first()).toBeHidden()

    await setStageWidth(page, 240)
    await expectNoHorizontalOverflow(stage)
    await expect(permToggleGroup).toHaveAttribute('data-fit', 'stack')
    await setStageWidth(page, null)

    // Verify RTL mirroring on TraceWaterfall arrows and depth padding.
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)

    await enRows.nth(0).focus()
    await page.keyboard.press('ArrowRight')
    await expect(enRows).toHaveCount(1)
    await page.keyboard.press('ArrowLeft')
    await expect(enRows).toHaveCount(5)

    const rtlDeepPads = await enRows
      .nth(3)
      .locator('[data-slot="trace-waterfall-label"]')
      .evaluate((el) => {
        const style = getComputedStyle(el)
        return { left: parseFloat(style.paddingLeft), right: parseFloat(style.paddingRight) }
      })
    expect(rtlDeepPads.right).toBeGreaterThan(rtlDeepPads.left)

    await setBenchState(page, { dir: 'ltr' })
    await waitFrames(page, 2)

    // Move focus/pointer away from CopyButtons so no transient tooltips linger during audit.
    await page.mouse.move(0, 0)
    await stage.getByRole('heading', { level: 1 }).click()
    await expect(stage.locator('[data-slot="copy-button"][data-state="copied"]')).toHaveCount(0, { timeout: 4500 })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('steer:running:q1:n4:r1')
        await expect(telemetry).toContainText('trail:st3:none:rev1')
        await expect(telemetry).toContainText('handoff:i4:t1->verifier')
        await expect(telemetry).toContainText('cmd:success:1')
        await expect(telemetry).toContainText('perm:always:deny:always')
      },
    })
  })

  assertNoErrors()
})

test.describe('Agent workflows on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch interactions across all 9 components pass 44px touch targets, zero overflow and mobile audit in light, dark and RTL', async ({ page }) => {
    await installClipboardSpy(page)
    const { stage, assertNoErrors } = await openBench(page, 'agent-workflows')
    const telemetry = stage.getByTestId('agent-workflows-telemetry')

    const steeringSection = stage.getByTestId('agent-steering-section')
    const trailPrimary = stage.getByTestId('agent-trail-primary')
    const handoffSection = stage.getByTestId('agent-handoff-section')
    const traceEnSection = stage.getByTestId('trace-waterfall-en')
    const traceItSection = stage.getByTestId('trace-waterfall-it')
    const reasoningHost = stage.getByTestId('reasoning-host')
    const toolCallsInline = stage.getByTestId('tool-calls-inline')
    const toolCallGroupHost = stage.getByTestId('tool-call-group-host')
    const permSection = stage.getByTestId('permission-request-section')

    // 1. AgentSteering: type & tap queue submit button (leaving 2 queued notes so queue buttons are audited), pause & resume.
    const steeringField = steeringSection.getByRole('textbox', { name: 'Steer the agent', exact: true })
    await steeringField.tap()
    await page.keyboard.type('Check dark contrast')
    await steeringSection.getByRole('button', { name: 'Queue for the next step', exact: true }).tap()
    await expect(telemetry).toContainText('steer:running:q2:n1:r0')
    const pauseBtn = steeringSection.locator('[data-slot="agent-steering-pause"]')
    await pauseBtn.tap()
    await expect(pauseBtn).toHaveAccessibleName('Resume')
    await pauseBtn.tap()
    await expect(pauseBtn).toHaveAccessibleName('Pause')

    // 2. AgentTrail: tap `+1 more` to unfold all 7 substeps, tap `Needs you`, tap `Approve`.
    const primaryRegion = trailPrimary.getByRole('region', { name: 'Harmonize', exact: true })
    await primaryRegion.getByRole('button', { name: '+1 more', exact: true }).tap()
    await expect(primaryRegion.getByText('Action 7', { exact: true })).toBeVisible()
    await primaryRegion.getByRole('button', { name: 'Needs you', exact: true }).tap()
    await primaryRegion.getByRole('button', { name: 'Approve', exact: true }).tap()
    await expect(telemetry).toContainText('trail:st3:none:rev0')

    // 3. AgentHandoff: single-column stacked relay on 390px, tap copy command, tap lost item & restore.
    const handoffRegion = handoffSection.getByRole('region', { name: 'Agent handoff', exact: true })
    await expect(handoffRegion.locator('[data-slot="agent-handoff-arrow-narrow"]').first()).toBeVisible()
    await expect(handoffRegion.locator('[data-slot="agent-handoff-arrow-wide"]').first()).toBeHidden()
    await clearClipboardWrites(page)
    await handoffRegion.getByRole('button', { name: 'Copy command', exact: true }).tap()
    await expect.poll(() => getClipboardWrites(page)).toEqual(['codex resume sess_42'])
    await handoffRegion.getByRole('button', { name: /raw logs/ }).tap()
    await handoffRegion.getByRole('button', { name: 'Add back raw logs', exact: true }).tap()
    await expect(telemetry).toContainText('handoff:i4:none')

    // 4. TraceWaterfall: stacked rows (axis & detail hidden at 390px), tap 44px collapse/expand toggle, tap row to open dialog.
    const enWaterfall = traceEnSection.locator('[data-slot="trace-waterfall"]')
    const enRows = enWaterfall.getByRole('tree', { name: 'Trace', exact: true }).getByRole('treeitem')
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-axis"]')).toBeHidden()
    await expect(enWaterfall.locator('[data-slot="trace-waterfall-detail"]').first()).toBeHidden()

    await enWaterfall.getByRole('button', { name: 'Collapse Verifier', exact: true }).tap()
    await expect(enRows).toHaveCount(3)
    await enWaterfall.getByRole('button', { name: 'Expand Verifier', exact: true }).tap()
    await expect(enRows).toHaveCount(5)

    await enRows.nth(1).tap()
    const mobilePlanDialog = page.getByRole('dialog', { name: 'Plan', exact: true })
    await expect(mobilePlanDialog).toBeVisible()
    await expectNoHorizontalOverflow(mobilePlanDialog)
    await mobilePlanDialog.getByRole('button', { name: 'Close', exact: true }).tap()
    await expect(mobilePlanDialog).toBeHidden()
    await expect(traceItSection.getByRole('region', { name: 'Traccia', exact: true })).toBeVisible()
    await expect(traceItSection.getByText('Più lenta', { exact: true })).toBeVisible()

    // 5. Reasoning, ToolCall, ToolCallGroup + ToolCallCard tap interactions.
    await reasoningHost.getByRole('button', { name: 'Finish thinking', exact: true }).tap()
    const reasoningTrigger = reasoningHost.locator('[data-slot="disclosure-row"]')
    await expect(reasoningTrigger).toHaveAttribute('aria-expanded', 'false')
    await reasoningTrigger.tap()
    await expect(reasoningTrigger).toHaveAttribute('aria-expanded', 'true')

    await toolCallsInline.locator('[data-slot="tool-call"]').first().locator('[data-slot="disclosure-row"]').tap()
    await expect(toolCallsInline.getByText('{"query":"tokens"}', { exact: true })).toBeVisible()

    await toolCallGroupHost.getByRole('button', { name: /Used 2 tools/ }).tap()
    await toolCallGroupHost.getByRole('button', { name: 'Retry', exact: true }).tap()
    await expect(telemetry).toContainText('cmd:success:1')

    // 6. PermissionRequest: tap scope, tap Allow, tap Change back to asking state so ToggleGroup is audited on mobile.
    const permCard = permSection.locator('[data-slot="permission-request"]')
    await permCard.getByRole('button', { name: 'Session', exact: true }).tap()
    await permCard.getByRole('button', { name: 'Allow', exact: true }).tap()
    await expect(permCard).toHaveAttribute('data-state', 'allowed')
    await permCard.getByRole('button', { name: 'Change', exact: true }).tap()
    await expect(permCard).toHaveAttribute('data-state', 'asking')

    // Settle CopyButton & dismiss any focused tooltip before touch-target and mobile audit checks.
    await stage.getByRole('heading', { level: 1 }).tap()
    await expect(stage.locator('[data-slot="copy-button"][data-state="copied"]')).toHaveCount(0, { timeout: 4500 })
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectTreeItemTouchHeights(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectTreeItemTouchHeights(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectTreeItemTouchHeights(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
