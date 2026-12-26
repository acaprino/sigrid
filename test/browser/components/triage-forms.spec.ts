// Per-component Playwright E2E suite for Batch 8D (`triage-forms`):
// supersedes the `DecisionInbox` coverage of `test/agent-patterns.test.tsx`, the `LinesComposer` coverage of
// `test/prompt-input.test.tsx`, and the `SwipeDeck` multi-touch pinch-zoom abort + `ArrowRight` coverage of
// `test/browser/narrow-previews.spec.ts`, plus full real interactive coverage for `Board` + `BoardCard`,
// `Wizard` (including R14 stationary Back/Next coordinate invariants), `AuthForm`, `ContactForm`, `ColorMatch`,
// `ThemeGallery`, container resizing `[720, 360, 240]`, light/dark schemes, `dir="rtl"`, `auditPage`, and 390px touch mobile.
import { expect, test, type Locator } from 'playwright/test'
import { COLORS } from '../../../src/colors'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  getInteractionEvents,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'
import { expectHeldPress } from '../helpers/press'

type Box = { x: number; y: number; width: number; height: number }

async function requireBox(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/**
 * Carries a `Board` card with the mouse to the top of `target`, so callers can assert the live `data-item-target` /
 * `data-insert` cues while the card is held, and lets it go there.
 */
async function carryBoardCard(source: Locator, target: Locator, whileHeld?: () => Promise<void>): Promise<void> {
  const page = source.page()
  await source.scrollIntoViewIfNeeded()
  const from = await requireBox(source)
  await page.mouse.move(from.x + 40, from.y + 12)
  await page.mouse.down()
  await page.mouse.move(from.x + 46, from.y + 14)
  const to = await requireBox(target)
  await page.mouse.move(to.x + to.width / 2, to.y + Math.min(to.height / 2, 90), { steps: 8 })
  if (whileHeld) await whileHeld()
  await page.mouse.up()
}

/**
 * Verifies zero document/stage horizontal overflow, zero spilled interactive controls outside horizontally
 * scrollable `[data-scroll-x]` board lanes, zero spilled buttons inside `LinesComposer`, and that the `Board`
 * scroller itself stays strictly inside stage bounds.
 */
async function expectZeroTriageOverflow(stage: Locator): Promise<void> {
  const report = await stage.evaluate((node) => {
    const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth
    const stageOverflow = node.scrollWidth - node.clientWidth
    const stageBox = node.getBoundingClientRect()
    const clipped: string[] = []
    const boardSpills: string[] = []
    const composerOverflowButtons: string[] = []

    for (const el of node.querySelectorAll<HTMLElement>(
      'button, input:not([type="hidden"]), [role="combobox"], [role="button"]',
    )) {
      if (el.closest('[inert], [aria-hidden="true"], [data-scroll-x]')) continue
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const rect = el.getBoundingClientRect()
      if (rect.width <= 1 || rect.height <= 1) continue
      if (rect.left < stageBox.left - 1.5 || rect.right > stageBox.right + 1.5) {
        clipped.push(el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName)
      }
    }

    for (const boxEl of node.querySelectorAll<HTMLElement>('[data-slot="board"], [data-slot="board"] [data-scroll-x]')) {
      const rect = boxEl.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      if (rect.left < stageBox.left - 1.5 || rect.right > stageBox.right + 1.5) {
        boardSpills.push(`${boxEl.getAttribute('data-slot') ?? 'board-scroll'} (${Math.round(rect.left)}..${Math.round(rect.right)} vs ${Math.round(stageBox.left)}..${Math.round(stageBox.right)})`)
      }
    }

    const composer = node.querySelector<HTMLElement>('[data-slot="lines-composer"]')
    if (composer) {
      const cBox = composer.getBoundingClientRect()
      for (const btn of composer.querySelectorAll<HTMLElement>('button')) {
        const style = getComputedStyle(btn)
        if (style.display === 'none' || style.visibility === 'hidden') continue
        const rect = btn.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) continue
        if (rect.left < cBox.left - 1.5 || rect.right > cBox.right + 1.5) {
          composerOverflowButtons.push(btn.getAttribute('aria-label') ?? btn.textContent?.trim() ?? btn.tagName)
        }
      }
    }

    return { docOverflow, stageOverflow, clipped, boardSpills, composerOverflowButtons }
  })

  expect(report.docOverflow, 'Document horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.stageOverflow, 'Stage horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.clipped, 'Non-scrolling interactive controls spilling outside stage').toEqual([])
  expect(report.boardSpills, 'Board scroller spilling outside stage').toEqual([])
  expect(report.composerOverflowButtons, 'LinesComposer buttons overflowing composer').toEqual([])
}

/**
 * Verifies >= 44px touch hit areas across all visible, non-`sr-only` interactive controls on coarse-pointer viewports:
 * buttons, comboboxes, custom radios (`ColorMatch`, `ThemeGallery`), Ark `Checkbox` / `RadioGroupItem` controls, and
 * text inputs (measured on `[data-slot="input-group"]` when wrapped in an `InputGroup`).
 */
async function expectTriageTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const isHiddenClip = (el: HTMLElement): boolean => {
      for (let cur: HTMLElement | null = el; cur && cur !== document.body; cur = cur.parentElement) {
        const s = getComputedStyle(cur)
        if (s.display === 'none' || s.visibility === 'hidden' || s.pointerEvents === 'none') return true
        if (/^inset\((50|100)%\)$/.test(s.clipPath) || /^rect\(0px,? 0px,? 0px,? 0px\)$/.test(s.clip)) return true
        const r = cur.getBoundingClientRect()
        if (r.width <= 1 || r.height <= 1) return true
      }
      return false
    }

    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [role="combobox"], [role="radio"]:not([aria-disabled="true"]), [data-slot="checkbox-control"]:not([data-disabled]), [data-slot="radio-group-item"]:not([data-disabled]), input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not(:disabled)',
    )
    for (const el of targets) {
      if (el.closest('[inert], [aria-hidden="true"]')) continue
      if (isHiddenClip(el)) continue
      const measure = el.tagName === 'INPUT' ? (el.closest<HTMLElement>('[data-slot="input-group"]') ?? el) : el
      const rect = measure.getBoundingClientRect()
      if (rect.width <= 1 || rect.height <= 1) continue
      checked += 1
      const after = getComputedStyle(measure, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        const name =
          el.getAttribute('aria-label') ||
          el.closest('[data-slot="checkbox"], label')?.querySelector('input')?.getAttribute('aria-label') ||
          el.textContent?.trim() ||
          el.tagName
        issues.push(`${name} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { checked, issues }
  }, minPx)

  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('A folded decision opens in place after a press, and at once from the keyboard, at first paint and with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'triage-forms', { motion: 'premium' })
  const transitions = await stage.evaluateHandle((root) => {
    const seen = new Set<string>()
    root.addEventListener('transitionrun', (event) => {
      if (event instanceof TransitionEvent && event.target instanceof HTMLElement && event.target.hasAttribute('data-reveal')) {
        seen.add(`${event.target.dataset.slot}:${event.propertyName}`)
      }
    })
    return seen
  })
  const inbox = stage.getByTestId('decision-inbox-section').getByRole('region', { name: 'Decisions', exact: true })
  const content = (id: string) => inbox.locator(`[data-decision-id="${id}"] [data-slot="decision-inbox-content"]`)

  // A decision that is open when the page is drawn did not open: it is still.
  const drawnOpen = stage.getByTestId('decision-inbox-it').locator('[data-slot="decision-inbox-content"]')
  await expect(drawnOpen).toBeVisible()
  await expect(drawnOpen).not.toHaveAttribute('data-reveal')

  // The keyboard opens a folded decision at once and takes the focus to its answer.
  const foldedTwo = inbox.getByRole('button', { name: /^Open decision: / }).nth(1)
  await foldedTwo.press('Enter')
  await expect(content('two')).toBeVisible()
  await expect(content('two')).not.toHaveAttribute('data-reveal')

  // A press opens it in place, the focus on its answer as before.
  await inbox.getByRole('button', { name: 'Open decision: First decision', exact: true }).click()
  await expect(content('one')).toHaveAttribute('data-reveal', '')
  await expect.poll(() => transitions.evaluate((seen) => [...seen])).toEqual(expect.arrayContaining(['decision-inbox-content:opacity']))
  await expect(inbox.getByRole('button', { name: 'Apply', exact: true })).toBeVisible()

  // With reduced motion the same press marks nothing to move.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(page.locator('[data-bench-ready="triage-forms"]')).toBeVisible()
  await inbox.getByRole('button', { name: 'Open decision: First decision', exact: true }).click()
  await expect(content('one')).toBeVisible()
  await expect(content('one')).not.toHaveAttribute('data-reveal')
  assertNoErrors()
})

test('DecisionInbox, LinesComposer, SwipeDeck, Board, Wizard, AuthForm, ContactForm, ColorMatch and ThemeGallery behavior, R14, resizing and RTL', async ({
  page,
}) => {
  const { stage, assertNoErrors } = await openBench(page, 'triage-forms')
  const telemetry = stage.getByTestId('triage-forms-telemetry')

  const inboxSection = stage.getByTestId('decision-inbox-section')
  const itInboxWrap = stage.getByTestId('decision-inbox-it')
  const linesSection = stage.getByTestId('lines-composer-section')
  const deckSection = stage.getByTestId('swipe-deck-section')
  const boardSection = stage.getByTestId('board-section')
  const wizardSection = stage.getByTestId('wizard-section')
  const authSection = stage.getByTestId('auth-form-section')
  const contactSection = stage.getByTestId('contact-form-section')
  const colorMatchSection = stage.getByTestId('color-match-section')
  const gallerySection = stage.getByTestId('theme-gallery-section')

  // Strictly one h1 and zero R3 primary-action or R4 surface-nesting conflicts at rest.
  await expect(stage.locator('h1')).toHaveCount(1)
  const devConflicts = await page.evaluate(() => {
    const win = window as unknown as {
      __sigridPrimaryActions?: { conflicts: () => readonly unknown[] }
      __sigridSurfaces?: { conflicts: () => readonly unknown[] }
    }
    return {
      primary: win.__sigridPrimaryActions ? win.__sigridPrimaryActions.conflicts().length : 0,
      surface: win.__sigridSurfaces ? win.__sigridSurfaces.conflicts().length : 0,
    }
  })
  expect(devConflicts).toEqual({ primary: 0, surface: 0 })

  await test.step('DecisionInbox says a risk with a word, in the language in use', async () => {
    const said = stage.locator('[data-slot="decision-inbox"]').getByText(/^(Needs care|Risky|Richiede attenzione|Rischiosa)$/)
    expect(await said.count()).toBeGreaterThan(0)
  })

  await test.step('DecisionInbox handles collapsed open focus, pending guard, async reject retry + alert, foldDelayMs=0 auto-advance, empty state and Italian WordsProvider', async () => {
    const inbox = inboxSection.getByRole('region', { name: 'Decisions', exact: true })
    await expect(inbox).toContainText('2 need your input')

    // Expanding a focused collapsed row moves keyboard focus directly to its primary Apply action.
    const foldedFirst = inbox.getByRole('button', { name: 'Open decision: First decision', exact: true })
    await expectHeldPress(foldedFirst)
    await foldedFirst.focus()
    await foldedFirst.click()
    const applyBtn = inbox.getByRole('button', { name: 'Apply', exact: true })
    const skipBtn = inbox.getByRole('button', { name: 'Skip', exact: true })
    await expect(applyBtn).toBeFocused()
    await expect(inbox.getByText('muro', { exact: true })).toBeVisible()
    await expect(inbox.getByText('codex', { exact: true })).toBeVisible()

    // First Apply stays pending; the other answer is out of reach while it is in flight (it looked pressable and
    // a press on it played the failure cue), and open count remains 2.
    await applyBtn.click()
    await expect(telemetry).toContainText('decideCalls:1')
    await expect(inbox.locator('[data-decision-id="one"]')).toHaveAttribute('aria-busy', 'true')
    await expect(skipBtn).toBeDisabled()
    await expect(applyBtn).toBeFocused()
    await skipBtn.click({ force: true })
    await expect(telemetry).toContainText('decideCalls:1')
    await expect(inbox).toContainText('2 need your input')

    // Rejecting the pending decision leaves the row open, gives both answers back and surfaces the retry alert.
    await inboxSection.getByRole('button', { name: 'Reject pending decision', exact: true }).click()
    const alert = inbox.getByRole('alert')
    await expect(alert).toBeVisible()
    await expect(alert).toContainText(/Try again/)
    await expect(skipBtn).toBeEnabled()

    // Focusing Apply and retrying succeeds: foldDelayMs=0 folds first row, unfolds second, and moves focus to Continue.
    await applyBtn.focus()
    await applyBtn.click()
    await expect(inbox).toContainText('1 needs your input')
    await expect(inbox.locator('[data-decision-id="one"]')).toHaveAttribute('data-gone', '')
    const continueBtn = inbox.getByRole('button', { name: 'Continue', exact: true })
    await expect(continueBtn).toBeFocused()
    await expect(telemetry).toContainText('decideCalls:2 decideLog:one:primary')

    // Answering the final decision reaches the All caught up empty state.
    await inbox.getByRole('button', { name: 'Stop', exact: true }).click()
    await expect(inbox).toHaveAttribute('data-clear', '')
    await expect(inbox).toContainText('All caught up')
    await expect(inbox.locator('[data-slot="decision-inbox-empty"]')).toBeVisible()
    await expect(telemetry).toContainText('decideLog:one:primary,two:secondary')

    // Italian WordsProvider localization renders Italian region, count, confirmation and empty copy.
    const itInbox = itInboxWrap.getByRole('region', { name: 'Decisioni', exact: true })
    await expect(itInbox).toContainText('1 richiede la tua scelta')
    await itInbox.getByRole('button', { name: 'Sì', exact: true }).click()
    await expect(itInbox).toContainText('Tutto deciso')
    await expect(itInbox.locator('[data-slot="decision-inbox-empty"]')).toContainText('Nessuna decisione in attesa')
    await expect(telemetry).toContainText('itDecided:it-1:primary')

    // The app takes the answer back at once and passes the decision again: it opens again with both answers, and the
    // fold of the answer it had does not come to close it.
    await itInboxWrap.getByRole('button', { name: 'Take the answer back', exact: true }).click()
    await expect(itInbox).toContainText('1 richiede la tua scelta')
    await page.waitForTimeout(400)
    await expect(itInbox.locator('[data-decision-id="it-1"]')).not.toHaveAttribute('data-gone')
    await expect(itInbox.getByRole('button', { name: 'Sì', exact: true })).toBeVisible()
    await itInbox.getByRole('button', { name: 'No', exact: true }).click()
    await expect(itInbox).toContainText('Tutto deciso')
    await expect(telemetry).toContainText('itDecided:it-1:secondary')
  })

  await test.step('LinesComposer mirrors marks cleanly, gates empty & readOnly states, handles Ctrl+Enter/Ctrl+Shift+Enter and tools without secondary', async () => {
    const composer = linesSection.locator('[data-slot="lines-composer"]')
    const row = linesSection.locator('[data-slot="lines-composer-row"]')
    const field = linesSection.getByRole('textbox', { name: 'Lines', exact: true })
    const primary = linesSection.getByRole('button', { name: 'Keep as is', exact: true })
    const secondary = linesSection.getByRole('button', { name: 'Sort', exact: true })

    // Empty state: both commands disabled, key shortcuts wired, container query & flex-wrap classes present, no tools slot.
    await expect(primary).toHaveAttribute('aria-keyshortcuts', 'Control+Enter Meta+Enter')
    await expect(primary).toBeDisabled()
    await expect(secondary).toBeDisabled()
    await expect(composer).toHaveClass(/@container\/composer/)
    await expect(composer).toHaveClass(/\bw-full\b/)
    await expect(row).toHaveClass(/\bflex-wrap\b/)
    await expect(linesSection.locator('[data-slot="lines-composer-tools"]')).toHaveCount(0)
    await expect(primary).toHaveClass(/\bms-auto\b/)
    const kbdClasses = await composer.locator('[data-slot="kbd"]').evaluateAll((els) => els.map((el) => el.className))
    expect(kbdClasses).toHaveLength(2)
    expect(kbdClasses.every((cls) => cls.includes('@max-md/composer:hidden'))).toBe(true)

    await field.focus()
    await page.keyboard.press('Control+Enter')
    await expect(telemetry).toContainText('linesP:0 linesS:0')

    // Mark the textarea DOM node so we verify it keeps identity from empty to marked text.
    await field.evaluate((el) => {
      ;(el as HTMLElement).dataset['sameField'] = '1'
    })

    const sampleText = 'Call Ada tomorrow\nPay rent\n'
    await field.fill(sampleText)
    await expect(field).toHaveAttribute('data-same-field', '1')
    await expect(primary).toBeEnabled()
    await expect(secondary).toBeEnabled()

    // Button order stays [Sort, Keep as is].
    const rowButtonLabels = await row.getByRole('button').evaluateAll((els) =>
      els.map((el) => el.textContent?.trim() ?? ''),
    )
    expect(rowButtonLabels[0]).toContain('Sort')
    expect(rowButtonLabels[1]).toContain('Keep as is')

    // Mirror renders exact text + trailing ZWSP and valid non-overlapping marks only (skipping NaN, negative, overlapping, OOB).
    const mirror = composer.locator('[data-slot="lines-composer-mirror"]')
    await expect(mirror).toHaveAttribute('aria-hidden', 'true')
    await expect(mirror).toHaveText(`${sampleText}\u200b`)
    const markReport = await mirror.locator('[data-slot="lines-composer-mark"]').evaluateAll((els) =>
      els.map((el) => ({
        text: el.textContent,
        ownColor: el.getAttribute('data-own-color'),
        hue: el.getAttribute('data-hue'),
        dot: (el as HTMLElement).style.getPropertyValue('--mark-dot'),
      })),
    )
    expect(markReport).toEqual([
      { text: 'Call', ownColor: 'given', hue: null, dot: '#00857a' },
      { text: 'Ada', ownColor: 'hue', hue: 'blue', dot: '' },
      { text: 'tomorrow', ownColor: null, hue: null, dot: '' },
    ])

    // Enter / Shift+Enter stay with the textarea; IME composition (keyCode 229) and key repeat run nothing.
    await field.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Shift+Enter')
    await expect(telemetry).toContainText('linesP:0 linesS:0')
    await field.fill(sampleText)

    await field.evaluate((el) => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, keyCode: 229, bubbles: true, cancelable: true }))
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, repeat: true, bubbles: true, cancelable: true }))
    })
    await expect(telemetry).toContainText('linesP:0 linesS:0')

    // Ctrl+Enter runs primary once with trimmed text, preserves field value, and keeps focus on the textarea.
    await field.focus()
    await page.keyboard.press('Control+Enter')
    await expect(telemetry).toContainText('linesP:1 linesS:0 lastP:Call Ada tomorrow|Pay rent')
    await expect(field).toHaveValue(sampleText)
    await expect(field).toBeFocused()

    // Ctrl+Shift+Enter runs secondary once without invoking primary.
    await page.keyboard.press('Control+Shift+Enter')
    await expect(telemetry).toContainText('linesP:1 linesS:1')
    await expect(telemetry).toContainText('lastS:Call Ada tomorrow|Pay rent')
    await expect(field).toHaveValue(sampleText)

    // Clicking primary button runs primary again and returns focus back to the textarea.
    await primary.click()
    await expect(telemetry).toContainText('linesP:2 linesS:1')
    await expect(field).toBeFocused()

    // Read-only keeps both commands in place and disabled, ignoring Ctrl+Enter.
    const readOnlyBtn = linesSection.getByRole('button', { name: 'Read-only', exact: true })
    await readOnlyBtn.click()
    await expect(field).toHaveJSProperty('readOnly', true)
    await expect(primary).toBeDisabled()
    await expect(secondary).toBeDisabled()
    await field.focus()
    await page.keyboard.press('Control+Enter')
    await expect(telemetry).toContainText('linesP:2 linesS:1')
    await readOnlyBtn.click()
    await expect(primary).toBeEnabled()

    // Without secondary + with tools: tools slot renders Attach and Ctrl+Shift+Enter never falls back to primary.
    const toolsBtn = linesSection.getByRole('button', { name: 'Tools without secondary', exact: true })
    await toolsBtn.click()
    const toolsSlot = composer.locator('[data-slot="lines-composer-tools"]')
    await expect(toolsSlot).toBeVisible()
    await toolsSlot.getByRole('button', { name: 'Attach', exact: true }).click()
    await expect(telemetry).toContainText('attach:1')
    await field.focus()
    await page.keyboard.press('Control+Shift+Enter')
    await expect(telemetry).toContainText('linesP:2 linesS:1')
    await toolsBtn.click()
    await expect(secondary).toBeVisible()
  })

  await test.step('SwipeDeck handles short-drag settle, pointer drag commit, keyboard ArrowRight/ArrowLeft, action buttons and empty state', async () => {
    const deck = deckSection.locator('[data-slot="swipe-deck"]')
    const topCard = deck.locator('[data-slot="swipe-deck-card"]')
    await expect(topCard).toHaveAttribute('aria-label', 'Approve design tokens')
    await expect(topCard).toHaveCSS('touch-action', /pinch-zoom/)

    // Short drag below SWIPE_DISTANCE_PX (96px) settles back without committing.
    await topCard.scrollIntoViewIfNeeded()
    const box = await requireBox(topCard)
    const cx = Math.round(box.x + box.width / 2)
    const cy = Math.round(box.y + box.height / 2)
    await page.mouse.move(cx, cy)
    await page.mouse.down()
    await page.mouse.move(cx + 40, cy, { steps: 6 })
    await expect(topCard).not.toHaveAttribute('data-toward', /.*/)
    // Hold briefly so release velocity stays below SWIPE_FLICK (true slow short drag, not a flick).
    await page.waitForTimeout(120)
    await page.mouse.up()
    await expect(topCard).toHaveAttribute('aria-label', 'Approve design tokens')
    await expect(topCard).toHaveCSS('translate', 'none')
    await expect(telemetry).toContainText('deckLeft:4')

    // Full drag past 96px marks data-toward="right" mid-drag and commits on release.
    await page.mouse.move(cx, cy)
    await page.mouse.down()
    await page.mouse.move(cx + 120, cy, { steps: 5 })
    await expect(topCard).toHaveAttribute('data-toward', 'right')
    await page.mouse.up()
    await expect(topCard).toHaveAttribute('aria-label', 'Review mobile spacing')
    await expect(telemetry).toContainText('deckLeft:3 deckLog:card-1:right')

    // Keyboard ArrowRight and ArrowLeft commit decisions and advance focus to the next top card.
    await topCard.focus()
    await topCard.press('ArrowRight')
    await expect(topCard).toHaveAttribute('aria-label', 'Merge keyboard audit')
    await expect(topCard).toBeFocused()
    await expect(telemetry).toContainText('deckLeft:2 deckLog:card-1:right,card-2:right')

    // The buttons are pressed one card after the other: with the last card they are where they were (R14).
    const skipAction = deck.getByRole('button', { name: 'Skip', exact: true })
    const skipTop = async () => (await requireBox(skipAction)).y - (await requireBox(deck)).y
    const skipBefore = await skipTop()
    await topCard.press('ArrowLeft')
    await expect(topCard).toHaveAttribute('aria-label', 'Tag release candidate')
    await expect(topCard).toBeFocused()
    expect(await skipTop()).toBeCloseTo(skipBefore, 0)

    // Action button drains the last card to the empty state and disables both buttons.
    const keepAction = deck.getByRole('button', { name: 'Keep', exact: true })
    await skipAction.click()
    await expect(deck.locator('[data-slot="swipe-deck-empty"]')).toHaveText('Nothing left')
    await expect(skipAction).toBeDisabled()
    await expect(keepAction).toBeDisabled()
    await expect(telemetry).toContainText('deckLeft:0')

    // A card picked up during its return follows the new drag immediately, without jumping to the origin.
    const reset = deckSection.getByRole('button', { name: 'Reset deck', exact: true })
    await reset.click()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    await expect(deck).toHaveAttribute('data-motion-mode', 'on')
    await topCard.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const origin = await requireBox(topCard)
    const x = origin.x + origin.width / 2
    const y = origin.y + origin.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 64, y, { steps: 6 })
    await page.waitForTimeout(120)
    // Hold the return at its first frame so even a slow runner can catch it.
    await topCard.evaluate(el => {
      window.addEventListener('pointerup', () => {
        for (const animation of el.getAnimations()) animation.playbackRate = 0
      }, { once: true })
    })
    await page.mouse.up()
    const shift = () => topCard.evaluate(el => parseFloat(getComputedStyle(el).translate))
    const returning = await shift()
    expect(returning).toBeGreaterThan(0)
    await page.mouse.down()
    await page.mouse.move(x + 44, y)
    await waitFrames(page, 2)
    expect(await shift()).toBeCloseTo(returning - 20, 0)
    await page.waitForTimeout(120)
    await page.mouse.up()
    await expect(topCard).toHaveCSS('translate', 'none')

    // Tab can leave during an exit. The next card must respect that move.
    await topCard.press('ArrowRight')
    await page.keyboard.press('Tab')
    await expect(topCard).toHaveAttribute('aria-label', 'Review mobile spacing')
    await expect(skipAction).toBeFocused()
    await clearInteractionEvents(page)
    await skipAction.press('Enter')
    await expect(topCard).toHaveAttribute('aria-label', 'Merge keyboard audit')
    await keepAction.click()
    await expect(topCard).toHaveAttribute('aria-label', 'Tag release candidate')
    await keepAction.press('Space')
    await expect(deck.locator('[data-slot="swipe-deck-empty"]')).toBeFocused()
    const commits = (await getInteractionEvents(page)).filter(e => e.kind === 'commit' && /^(Skip|Keep):/.test(e.label ?? ''))
    expect(commits.map(e => e.source)).toEqual(['keyboard', 'pointer', 'keyboard'])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await setBenchState(page, { motion: 'off' })

    // Restore deck cards so subsequent resize, RTL and audit passes inspect a populated deck.
    await reset.click()
    await expect(topCard).toHaveAttribute('aria-label', 'Approve design tokens')
    await expect(telemetry).toContainText('deckLeft:4')
  })

  await test.step('Board and BoardCard support card open vs checkbox, a mouse carry across lanes, keyboard move menu and in-column reorder', async () => {
    const board = boardSection.locator('[data-slot="board"]')
    const todoLane = board.locator('[data-slot="board-column"][data-column-id="todo"]')
    const progressLane = board.locator('[data-slot="board-column"][data-column-id="progress"]')
    const doneLane = board.locator('[data-slot="board-column"][data-column-id="done"]')

    await expect(todoLane.locator('[data-slot="count"]')).toHaveText('2')
    await expect(progressLane.locator('[data-slot="count"]')).toHaveText('1')
    await expect(doneLane.locator('[data-slot="count"]')).toHaveText('0')
    await expect(doneLane.locator('[data-slot="board-empty"]')).toBeVisible()

    // Clicking card title opens card; ticking card checkbox toggles completion without firing card open.
    const firstCard = todoLane.locator('[data-slot="board-item"][data-item-key="b-1"]')
    await firstCard.getByRole('button', { name: 'Triage incoming reports', exact: true }).click()
    await expect(telemetry).toContainText('card:b-1')

    const checkCard = todoLane.locator('[data-slot="board-item"][data-item-key="b-2"]')
    const checkInput = checkCard.getByRole('checkbox', { name: 'Complete Check accessibility tree', exact: true })
    await checkInput.locator('..').click()
    await expect(checkInput).toBeChecked()
    await expect(checkCard.locator('[data-slot="board-card-title"]')).toHaveAttribute('data-done', '')
    await expect(telemetry).toContainText('card:b-1')

    // The mouse carries `b-1` from To do to the empty Done lane, which lights while the card is held over it.
    await carryBoardCard(firstCard, doneLane, async () => {
      await expect(doneLane).toHaveAttribute('data-item-target', 'true')
    })
    await expect(doneLane).not.toHaveAttribute('data-item-target', /.*/)
    await expect(todoLane.locator('[data-slot="count"]')).toHaveText('1')
    await expect(doneLane.locator('[data-slot="count"]')).toHaveText('1')
    await expect(doneLane.locator('[data-slot="board-item"][data-item-key="b-1"] [data-slot="board-card-title"]')).toHaveAttribute(
      'data-done',
      '',
    )

    // Keyboard move menu transfers `b-2` from To do to In progress and restores focus to its move button.
    const moveB2 = todoLane.getByRole('button', { name: 'Move Check accessibility tree', exact: true })
    await moveB2.focus()
    await moveB2.press('Enter')
    const progressOption = page.getByRole('menuitem', { name: 'In progress', exact: true })
    await expect(progressOption).toBeVisible()
    await progressOption.click()

    await expect(todoLane.locator('[data-slot="count"]')).toHaveText('0')
    await expect(progressLane.locator('[data-slot="count"]')).toHaveText('2')
    const movedB2Btn = progressLane.getByRole('button', { name: 'Move Check accessibility tree', exact: true })
    await expect(movedB2Btn).toBeFocused()
    await expect(telemetry).toContainText('board:todo()|progress(b-3,b-2)|done(b-1)')

    // In-column keyboard reorder moves `b-2` above `b-3` inside In progress.
    await movedB2Btn.press('Enter')
    await page.getByRole('menuitem', { name: 'Move up', exact: true }).click()
    await expect(telemetry).toContainText('board:todo()|progress(b-2,b-3)|done(b-1)')
  })

  await test.step('Wizard enforces blockedReason, transfers title focus, preserves answers and keeps Back/Next controls stationary (R14)', async () => {
    const wizard = wizardSection.locator('[data-slot="wizard"]')
    const actions = wizard.locator('[data-slot="wizard-actions"]')
    const reservedBack = actions.locator('button[type="button"]')
    const submitBtn = actions.locator('button[type="submit"]')

    // Center the bounded wizard in viewport so focus on step titles causes zero window scroll during R14 measurements.
    await wizard.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)

    // Step 0 starts blocked while workspace name is empty; Back reserves its slot invisibly.
    await expect(wizard.locator('[data-slot="wizard-title"]')).toHaveText('Name your workspace')
    await expect(reservedBack).toBeDisabled()
    await expect(reservedBack).toHaveCSS('visibility', 'hidden')
    await expect(submitBtn).toHaveText('Continue')
    await expect(submitBtn).toHaveAttribute('aria-disabled', 'true')
    await expect(wizard.locator('[data-slot="wizard-blocked-reason"]')).toHaveText('Enter a workspace name')

    await submitBtn.click({ force: true })
    await expect(telemetry).toContainText('wizStep:0')

    const workspaceInput = wizard.getByRole('textbox', { name: 'Workspace name', exact: true })
    await workspaceInput.fill('North Hub')
    await expect(submitBtn).not.toHaveAttribute('aria-disabled', 'true')
    await expect(wizard.locator('[data-slot="wizard-blocked-reason"]')).toHaveText('')

    // Capture exact Step 0 button boxes and scroll position before stepping.
    const scrollY0 = await page.evaluate(() => window.scrollY)
    const backBox0 = await requireBox(reservedBack)
    const nextBox0 = await requireBox(submitBtn)

    // Enter inside the step input submits Step 0 -> Step 1 (which renders two fields instead of one).
    await workspaceInput.press('Enter')
    await expect(telemetry).toContainText('wizStep:1')
    const stepTitle = wizard.locator('[data-slot="wizard-title"]')
    await expect(stepTitle).toHaveText('Assign a triage lead')
    await expect(stepTitle).toBeFocused()

    const visibleBack = wizard.getByRole('button', { name: 'Back', exact: true })
    await expect(visibleBack).toBeVisible()
    await expect(visibleBack).toBeEnabled()

    const scrollY1 = await page.evaluate(() => window.scrollY)
    const backBox1 = await requireBox(visibleBack)
    const nextBox1 = await requireBox(submitBtn)
    expect(Math.abs(scrollY1 - scrollY0)).toBeLessThanOrEqual(1)
    expect(Math.abs(backBox1.x - backBox0.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(backBox1.y - backBox0.y)).toBeLessThanOrEqual(1)
    expect(Math.abs(backBox1.width - backBox0.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(backBox1.height - backBox0.height)).toBeLessThanOrEqual(1)
    expect(Math.abs(nextBox1.x - nextBox0.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(nextBox1.y - nextBox0.y)).toBeLessThanOrEqual(1)
    expect(Math.abs(nextBox1.width - nextBox0.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(nextBox1.height - nextBox0.height)).toBeLessThanOrEqual(1)

    // Edit Lead name and advance to Step 2 (`Complete` label): Back stays fixed and Continue's midpoint hits Complete (R14).
    const leadInput = wizard.getByRole('textbox', { name: 'Lead name', exact: true })
    await leadInput.fill('Elena Vance')
    await submitBtn.click({ force: true })
    await expect(telemetry).toContainText('wizStep:2')
    await expect(stepTitle).toHaveText('Confirm setup')
    await expect(stepTitle).toBeFocused()
    await expect(submitBtn).toHaveText('Complete')
    await expect(wizard.getByTestId('wizard-review-summary')).toContainText('Workspace: North Hub')
    await expect(wizard.getByTestId('wizard-review-summary')).toContainText('Lead: Elena Vance')

    const backBox2 = await requireBox(visibleBack)
    const finishBox2 = await requireBox(submitBtn)
    expect(Math.abs(backBox2.x - backBox0.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(backBox2.y - backBox0.y)).toBeLessThanOrEqual(1)
    expect(Math.abs(finishBox2.y - nextBox0.y)).toBeLessThanOrEqual(1)
    expect(Math.abs(finishBox2.height - nextBox0.height)).toBeLessThanOrEqual(1)
    expect(Math.abs(finishBox2.x + finishBox2.width - (nextBox0.x + nextBox0.width))).toBeLessThanOrEqual(1)
    const hitX = nextBox0.x + nextBox0.width / 2
    const hitY = nextBox0.y + nextBox0.height / 2
    expect(hitX).toBeGreaterThanOrEqual(finishBox2.x)
    expect(hitX).toBeLessThanOrEqual(finishBox2.x + finishBox2.width)
    expect(hitY).toBeGreaterThanOrEqual(finishBox2.y)
    expect(hitY).toBeLessThanOrEqual(finishBox2.y + finishBox2.height)

    // Back returns to Step 1 with identical button geometry and preserved values; re-advancing and clicking Complete finishes.
    await visibleBack.click()
    await expect(telemetry).toContainText('wizStep:1')
    await expect(leadInput).toHaveValue('Elena Vance')
    const backBoxAfterBack = await requireBox(visibleBack)
    const nextBoxAfterBack = await requireBox(submitBtn)
    expect(Math.abs(backBoxAfterBack.x - backBox0.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(backBoxAfterBack.y - backBox0.y)).toBeLessThanOrEqual(1)
    expect(Math.abs(nextBoxAfterBack.x - nextBox0.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(nextBoxAfterBack.y - nextBox0.y)).toBeLessThanOrEqual(1)

    // Going back does not undo the way made: the step reached is still a button of the path.
    const path = wizard.locator('[data-slot="step"]')
    await expect(path.nth(1)).toHaveAttribute('aria-current', 'step')
    await expect(path.nth(2).getByRole('button')).toBeVisible()

    await submitBtn.click({ force: true })
    await expect(telemetry).toContainText('wizStep:2')
    await submitBtn.click({ force: true })
    await expect(telemetry).toContainText('wizDone:1')

    // Clicking a completed step in `Steps` jumps back without losing earlier answers.
    await wizard.getByRole('button', { name: /Workspace/ }).click()
    await expect(telemetry).toContainText('wizStep:0')
    await expect(workspaceInput).toHaveValue('North Hub')
    await expect(path.nth(1)).toHaveAttribute('data-state', 'done')

    // An answer taken away closes the way past it; given again, the path goes straight to the step reached.
    await workspaceInput.fill('')
    await expect(path.getByRole('button')).toHaveCount(1)
    await workspaceInput.fill('North Hub')
    await path.nth(2).getByRole('button').click()
    await expect(telemetry).toContainText('wizStep:2')
    await expect(stepTitle).toBeFocused()

    // The app that starts the path again starts from nothing done.
    await wizardSection.getByRole('button', { name: 'Start over', exact: true }).click()
    await expect(telemetry).toContainText('wizStep:0')
    expect(await path.evaluateAll((steps) => steps.map((step) => step.getAttribute('data-state')))).toEqual(['current', 'upcoming', 'upcoming'])
    await expect(path.getByRole('button')).toHaveCount(0)
    await submitBtn.click({ force: true })
    await expect(telemetry).toContainText('wizStep:1')
  })

  await test.step('AuthForm validates missing email & short password, toggles password visibility, switches modes and submits cleanly', async () => {
    const form = authSection.locator('[data-slot="auth-form"]')
    await expect(form).toHaveAttribute('data-mode', 'signIn')

    // Empty sign-in triggers validation alerts and moves focus to Email.
    await form.locator('button[type="submit"]').click()
    await expect(form.getByText('Write an address like name@example.com.')).toBeVisible()
    await expect(form.getByRole('alert').filter({ hasText: 'Required' })).toBeVisible()
    await expect(form.getByLabel(/^Email/)).toBeFocused()
    await expect(telemetry).toContainText('authSubmits:0')

    // Provider action fires callback.
    await form.getByRole('button', { name: 'Continue with Acme', exact: true }).click()
    await expect(telemetry).toContainText('authProv:acme')

    // Switch to sign-up mode via the built-in link button.
    await form.locator('[data-slot="auth-form-other"]').getByRole('button', { name: 'Create your account', exact: true }).click()
    await expect(form).toHaveAttribute('data-mode', 'signUp')
    await expect(telemetry).toContainText('authMode:signUp')

    const nameField = form.getByLabel(/^Name/)
    const emailField = form.getByLabel(/^Email/)
    const passField = form.getByLabel(/^Password/)

    // What was wrong in the other form is not said here, and what this one asks is, before it is sent.
    await expect(form.getByRole('alert')).toHaveCount(0)
    await expect(passField).toHaveAccessibleDescription('Use at least 8 characters.')

    // Invalid email + short password (< 8 chars) + missing name fail validation and focus Name.
    await emailField.fill('invalid-address')
    await passField.fill('12345')
    await form.locator('button[type="submit"]').click()
    await expect(form.getByText('Write your name.')).toBeVisible()
    await expect(form.getByText('Write an address like name@example.com.')).toBeVisible()
    await expect(form.getByText('Use at least 8 characters.')).toBeVisible()
    await expect(nameField).toBeFocused()
    await expect(telemetry).toContainText('authSubmits:0')

    // Show/hide password toggle switches input type cleanly.
    const showToggle = form.getByRole('button', { name: 'Show password', exact: true })
    await expect(passField).toHaveAttribute('type', 'password')
    await showToggle.click()
    await expect(showToggle).toHaveAttribute('aria-pressed', 'true')
    await expect(passField).toHaveAttribute('type', 'text')
    await showToggle.click()
    await expect(passField).toHaveAttribute('type', 'password')

    // Valid sign-up clears field errors live and invokes onSubmit.
    await nameField.fill('Ada Lovelace')
    await emailField.fill('ada@example.com')
    await passField.fill('strongpass123')
    await expect(form.getByRole('alert')).toHaveCount(0)
    await form.locator('button[type="submit"]').click()
    await expect(telemetry).toContainText('authSubmits:1 authLast:signUp:ada@example.com:Ada Lovelace')

    // Switch back to sign-in, enter magic-link mode via Forgot password, submit and confirm inbox status.
    await form.locator('[data-slot="auth-form-other"]').getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(form).toHaveAttribute('data-mode', 'signIn')

    // Sent with Enter and refused: the focus never leaves the password, which is not written in meanwhile.
    await emailField.fill('wrong@example.com')
    await passField.press('Enter')
    await expect(form.locator('button[type="submit"]')).toHaveAttribute('aria-busy', 'true')
    await expect(passField).toBeFocused()
    await page.keyboard.type('zz')
    await page.evaluate(() => window.dispatchEvent(new Event('auth-refuse')))
    await expect(form.getByRole('alert')).toContainText('That address and password do not match')
    await expect(passField).toBeFocused()
    await expect(passField).toHaveValue('strongpass123')
    await emailField.fill('ada@example.com')

    // Each change of form that takes away the control in focus gives the focus to the title of the next one.
    await form.getByRole('button', { name: 'Forgot your password?', exact: true }).click()
    await expect(form).toHaveAttribute('data-mode', 'link')
    const linkTitle = form.getByRole('heading', { name: 'Sign in with a link', exact: true })
    await expect(linkTitle).toBeFocused()
    await emailField.press('Enter')
    const sentTitle = form.getByRole('heading', { name: 'Check your inbox', exact: true })
    await expect(sentTitle).toBeFocused()
    await expect(sentTitle).toHaveAccessibleDescription(/ada@example\.com/)
    await expect(telemetry).toContainText('authSubmits:2')
    await form.getByRole('button', { name: 'Use another address', exact: true }).click()
    await expect(form).toHaveAttribute('data-mode', 'link')
    await expect(linkTitle).toBeFocused()
  })

  await test.step('ContactForm validates fields, preserves drafts on send refusal, confirms submission and resets cleanly', async () => {
    const form = contactSection.locator('[data-slot="contact-form"]')
    const submit = form.getByRole('button', { name: 'Send message', exact: true })

    // Submitting empty shows all three validation errors and focuses Name.
    await submit.click()
    await expect(form.getByText('Write your name.')).toBeVisible()
    await expect(form.getByText('Write an address like name@example.com.')).toBeVisible()
    await expect(form.getByText('Write a message.')).toBeVisible()
    const nameInput = form.getByLabel(/^Name/)
    const emailInput = form.getByLabel(/^Email/)
    const messageInput = form.getByLabel(/^Message/)
    await expect(nameInput).toBeFocused()
    await expect(telemetry).toContainText('contactSubmits:0')

    // Bad email keeps Email invalid and moves focus to Email.
    await nameInput.fill('Grace Hopper')
    await emailInput.fill('grace@invalid')
    await messageInput.fill('Confirm triage forms batch')
    await submit.click()
    await expect(form.getByText('Write an address like name@example.com.')).toBeVisible()
    await expect(emailInput).toBeFocused()

    // Refused submit (`return false`) renders error Note while keeping draft values intact.
    await emailInput.fill('grace@example.com')
    const failToggle = contactSection.getByRole('button', { name: 'Simulate send failure', exact: true })
    await failToggle.click()
    await submit.click()
    await expect(form).toHaveAttribute('data-state', 'failed')
    await expect(form.getByText('Could not send your message. Try again.')).toBeVisible()
    await expect(nameInput).toHaveValue('Grace Hopper')
    await expect(messageInput).toHaveValue('Confirm triage forms batch')

    // Clearing failure flag lets submit succeed, moves focus to confirmation heading, and resets on Write another.
    await failToggle.click()
    await submit.click()
    const sentBox = contactSection.locator('[data-slot="contact-form"][data-state="sent"]')
    const sentHeading = sentBox.getByRole('heading', { name: 'Message sent', exact: true })
    await expect(sentHeading).toBeVisible()
    await expect(sentHeading).toBeFocused()
    await expect(telemetry).toContainText('contactSubmits:1 contactLast:Grace Hopper|grace@example.com')

    await sentBox.getByRole('button', { name: 'Write another message', exact: true }).click()
    await expect(contactSection.locator('[data-slot="contact-form"]')).toHaveAttribute('data-state', 'idle')
    await expect(contactSection.getByRole('heading', { name: 'Contact us', exact: true })).toBeFocused()
  })

  await test.step('ColorMatch updates live preview tokens across seeds, harmonies, spot and tone; ThemeGallery switches presets and custom tile', async () => {
    const sample = colorMatchSection.locator('[data-slot="color-match-sample"]')
    const initialPrimary = await sample.evaluate((el) => getComputedStyle(el).getPropertyValue('--color-primary').trim())
    await expect(sample).toHaveAttribute('data-harmony', 'complementary')

    // Selecting Emerald seed swatch updates state and repaints preview `--color-primary`.
    const colorGroup = colorMatchSection.getByRole('radiogroup', { name: 'Brand colour', exact: true })
    await colorGroup.locator('label[title="Emerald"]').click()
    await expect(telemetry).toContainText(`seed:${COLORS[7]}`)
    await expect
      .poll(() => sample.evaluate((el) => getComputedStyle(el).getPropertyValue('--color-primary').trim()))
      .not.toBe(initialPrimary)

    // Switching harmony, spot and vividness tone updates both radio state and preview attributes/tokens.
    const harmonyGroup = colorMatchSection.getByRole('radiogroup', { name: 'Colour harmony', exact: true })
    await harmonyGroup.getByRole('radio', { name: 'Tetradic', exact: true }).click()
    await expect(sample).toHaveAttribute('data-harmony', 'tetradic')
    await expect(telemetry).toContainText('harmony:tetradic')
    const harmony4 = await sample.evaluate((el) => getComputedStyle(el).getPropertyValue('--color-harmony-4').trim())
    expect(harmony4).not.toBe('')

    const spotGroup = colorMatchSection.getByRole('radiogroup', { name: 'Spot colour', exact: true })
    const noneSpot = spotGroup.getByRole('radio', { name: 'None', exact: true })
    await noneSpot.click()
    await expect(noneSpot).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('spot:none')

    const toneGroup = colorMatchSection.getByRole('radiogroup', { name: 'Vividness', exact: true })
    const vividTone = toneGroup.getByRole('radio', { name: 'Vivid', exact: true })
    await vividTone.click()
    await expect(vividTone).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('tone:vivid')

    // ThemeGallery preset click, keyboard ArrowRight selection and Custom tile selection.
    const gallery = gallerySection.getByRole('radiogroup', { name: 'Workspace themes', exact: true })
    const ashfallTile = gallery.getByRole('radio', { name: 'Ashfall', exact: true })
    const breraTile = gallery.getByRole('radio', { name: 'Brera', exact: true })
    const andanteTile = gallery.getByRole('radio', { name: 'Andante', exact: true })
    const meridianTile = gallery.getByRole('radio', { name: 'Meridian', exact: true })
    const customTile = gallery.getByRole('radio', { name: 'Custom', exact: true })

    await expect(ashfallTile).toHaveAttribute('aria-checked', 'true')
    await expect(ashfallTile.locator('svg')).toHaveCount(1)

    await breraTile.click()
    await expect(breraTile).toHaveAttribute('aria-checked', 'true')
    await expect(breraTile.locator('svg')).toHaveCount(1)
    await expect(ashfallTile).toHaveAttribute('aria-checked', 'false')
    await expect(ashfallTile.locator('svg')).toHaveCount(0)
    await expect(telemetry).toContainText('theme:brera')

    await breraTile.focus()
    await page.keyboard.press('ArrowRight')
    await expect(andanteTile).toBeFocused()
    await expect(andanteTile).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('theme:andante')

    await customTile.click()
    await expect(customTile).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('theme:custom customPicks:1')

    await meridianTile.click()
    await expect(meridianTile).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('theme:meridian')
  })

  await test.step('container resizing [720, 360, 240], viewports sweep, RTL mirroring and light/dark/RTL audits pass cleanly', async () => {
    const assertStatePreserved = async () => {
      await expect(telemetry).toContainText('decideLog:one:primary,two:secondary')
      await expect(telemetry).toContainText('linesP:2 linesS:1')
      await expect(telemetry).toContainText('board:todo()|progress(b-2,b-3)|done(b-1)')
      await expect(telemetry).toContainText('wizStep:1 wizDone:1')
      await expect(telemetry).toContainText('authSubmits:2')
      await expect(telemetry).toContainText('contactSubmits:1')
      await expect(telemetry).toContainText(`seed:${COLORS[7]} harmony:tetradic spot:none tone:vivid`)
      await expect(telemetry).toContainText('theme:meridian')
    }

    // Wide desktop fits all 3 board lanes without horizontal scrolling at all.
    await expectNoHorizontalOverflow(stage)

    const composerKbds = linesSection.locator('[data-slot="lines-composer"] [data-slot="kbd"]')
    const boardChips = boardSection.locator('[data-slot="board-chips"]')
    const wizardStepsSummary = wizardSection.locator('[data-slot="steps-summary"]')

    // Container widths [720, 360, 240]: LinesComposer hides kbd hints below 448px without button overflow;
    // Board reveals column chips and Wizard collapses Steps to summary on narrow widths.
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectZeroTriageOverflow(stage)
      await assertStatePreserved()
      if (width === 720) {
        await expect(composerKbds.nth(0)).toBeVisible()
        await expect(composerKbds.nth(1)).toBeVisible()
      } else {
        await expect(composerKbds.nth(0)).toBeHidden()
        await expect(composerKbds.nth(1)).toBeHidden()
        await expect(boardChips).toBeVisible()
        await expect(wizardStepsSummary).toBeVisible()
      }
    }
    await setStageWidth(page, null)

    // Live viewport sweep across desktop -> tablet -> phone -> desktop without reloading.
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(vp)
      await waitFrames(page, 2)
      await expectZeroTriageOverflow(stage)
      await assertStatePreserved()
    }

    // RTL mirroring: logical start/end flip on LinesComposer, Wizard and ThemeGallery while SwipeDeck actions stay LTR.
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectZeroTriageOverflow(stage)

    const rtlKeepBtn = await requireBox(linesSection.getByRole('button', { name: 'Keep as is', exact: true }))
    const rtlSortBtn = await requireBox(linesSection.getByRole('button', { name: 'Sort', exact: true }))
    expect(rtlKeepBtn.x).toBeLessThan(rtlSortBtn.x)

    const rtlWizBack = await requireBox(wizardSection.getByRole('button', { name: 'Back', exact: true }))
    const rtlWizNext = await requireBox(wizardSection.getByRole('button', { name: 'Continue', exact: true }))
    expect(rtlWizBack.x).toBeGreaterThan(rtlWizNext.x)

    const rtlGallery = gallerySection.getByRole('radiogroup', { name: 'Workspace themes', exact: true })
    const rtlAshfall = await requireBox(rtlGallery.getByRole('radio', { name: 'Ashfall', exact: true }))
    const rtlMeridian = await requireBox(rtlGallery.getByRole('radio', { name: 'Meridian', exact: true }))
    expect(rtlAshfall.x).toBeGreaterThan(rtlMeridian.x)

    // Right-to-left the horizontal arrows follow the page: ArrowLeft reaches the next theme, ArrowRight comes back.
    const rtlBrera = rtlGallery.getByRole('radio', { name: 'Brera', exact: true })
    const rtlAndante = rtlGallery.getByRole('radio', { name: 'Andante', exact: true })
    await rtlBrera.click()
    await page.keyboard.press('ArrowLeft')
    await expect(rtlAndante).toBeFocused()
    await expect(rtlAndante).toHaveAttribute('aria-checked', 'true')
    await page.keyboard.press('ArrowRight')
    await expect(rtlBrera).toBeFocused()
    await rtlGallery.getByRole('radio', { name: 'Meridian', exact: true }).click()

    const rtlDeckSkip = await requireBox(deckSection.getByRole('button', { name: 'Skip', exact: true }))
    const rtlDeckKeep = await requireBox(deckSection.getByRole('button', { name: 'Keep', exact: true }))
    expect(rtlDeckSkip.x).toBeLessThan(rtlDeckKeep.x)

    // Clean auditPage across light LTR, dark LTR, light RTL and dark RTL.
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectCleanAudit(page)
  })

  assertNoErrors()
})

test.describe('Triage and forms on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('SwipeDeck pinch-zoom abort + ArrowRight, touch taps, R14 mobile wizard stability, 44px touch targets and mobile audits pass in light, dark and RTL', async ({
    page,
    browserName,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'triage-forms')
    const telemetry = stage.getByTestId('triage-forms-telemetry')

    const inboxSection = stage.getByTestId('decision-inbox-section')
    const itInboxWrap = stage.getByTestId('decision-inbox-it')
    const linesSection = stage.getByTestId('lines-composer-section')
    const deckSection = stage.getByTestId('swipe-deck-section')
    const boardSection = stage.getByTestId('board-section')
    const wizardSection = stage.getByTestId('wizard-section')
    const authSection = stage.getByTestId('auth-form-section')
    const contactSection = stage.getByTestId('contact-form-section')
    const colorMatchSection = stage.getByTestId('color-match-section')
    const gallerySection = stage.getByTestId('theme-gallery-section')

    const card = deckSection.locator('[data-slot="swipe-deck-card"]').first()
    const initial = 'Approve design tokens'
    await test.step('SwipeDeck aborts a drag past threshold when a second finger starts a pinch-zoom', async (step) => {
      await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await waitFrames(page, 2)
      await expect(card).toHaveAttribute('aria-label', initial)
      await expect(card).toHaveCSS('touch-action', /pinch-zoom/)
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)

      // Real multi-touch pinch-zoom abort (supersedes `test/browser/narrow-previews.spec.ts` L381-401).
      const rect = await requireBox(card)
      const x = rect.x + rect.width / 2
      const y = rect.y + rect.height / 2
      const input = await page.context().newCDPSession(page)
      const finger = { x: x + 110, y, id: 1 }
      try {
        await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
        await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [finger] })
        await expect(card).toHaveAttribute('data-toward', 'right')
        await input.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [finger, { x: 10, y, id: 2 }],
        })
        await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      } finally {
        await input.detach()
      }

      await expect(card).toHaveAttribute('aria-label', initial)
      await expect(card).toHaveCSS('translate', 'none')
      await expect(telemetry).toContainText('deckLeft:4')
    })

    await test.step('SwipeDeck then accepts ArrowRight and a tap', async () => {
      // Keyboard ArrowRight still advances cleanly, right after the aborted pinch where a finger can move.
      await card.press('ArrowRight')
      await expect(card).not.toHaveAttribute('aria-label', initial)
      await expect(card).toHaveAttribute('aria-label', 'Review mobile spacing')

      // Tapping Skip button commits left cleanly.
      await deckSection.getByRole('button', { name: 'Skip', exact: true }).tap()
      await expect(card).toHaveAttribute('aria-label', 'Merge keyboard audit')
    })

    await test.step('touch taps drive DecisionInbox, LinesComposer, Board chips, Wizard R14, AuthForm, ContactForm, ColorMatch and ThemeGallery', async () => {
      // DecisionInbox async fail -> retry -> All caught up + Italian inbox tap.
      const inbox = inboxSection.getByRole('region', { name: 'Decisions', exact: true })
      await inbox.getByRole('button', { name: 'Open decision: First decision', exact: true }).tap()
      const applyBtn = inbox.getByRole('button', { name: 'Apply', exact: true })
      await applyBtn.tap()
      await inboxSection.getByRole('button', { name: 'Reject pending decision', exact: true }).tap()
      await expect(inbox.getByRole('alert')).toContainText(/Try again/)
      await applyBtn.tap()
      await expect(inbox).toContainText('1 needs your input')
      await inbox.getByRole('button', { name: 'Stop', exact: true }).tap()
      await expect(inbox).toContainText('All caught up')

      const itInbox = itInboxWrap.getByRole('region', { name: 'Decisioni', exact: true })
      await itInbox.getByRole('button', { name: 'Sì', exact: true }).tap()
      await expect(itInbox).toContainText('Tutto deciso')

      // LinesComposer hides key hints on 390px phone and runs primary command cleanly via tap.
      const composerKbds = linesSection.locator('[data-slot="lines-composer"] [data-slot="kbd"]')
      await expect(composerKbds.nth(0)).toBeHidden()
      await expect(composerKbds.nth(1)).toBeHidden()
      await linesSection.getByRole('textbox', { name: 'Lines', exact: true }).fill('Call Ada\nPay rent\n')
      await linesSection.getByRole('button', { name: 'Keep as is', exact: true }).tap()
      await expect(telemetry).toContainText('linesP:1')

      // Board shows column chips and 44px visible card move action on touch mobile.
      const board = boardSection.locator('[data-slot="board"]')
      const chips = board.locator('[data-slot="board-chips"]')
      await expect(chips).toBeVisible()
      const firstActions = board.locator('[data-slot="board-item"][data-item-key="b-1"] [data-slot="board-card-actions"]')
      await expect(firstActions).toHaveCSS('opacity', '1')
      const moveBox = await requireBox(board.getByRole('button', { name: 'Move Triage incoming reports', exact: true }))
      expect(moveBox.width).toBeGreaterThanOrEqual(43.5)
      expect(moveBox.height).toBeGreaterThanOrEqual(43.5)
      await chips.getByRole('button', { name: 'In progress', exact: true }).tap()
      await expect(chips.getByRole('button', { name: 'In progress', exact: true })).toHaveAttribute('aria-pressed', 'true')

      // Wizard R14 stability on 390px phone across Step 0 -> Step 1 tap transition.
      const wizard = wizardSection.locator('[data-slot="wizard"]')
      await wizard.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await waitFrames(page, 2)
      await wizard.getByRole('textbox', { name: 'Workspace name', exact: true }).fill('Mobile Hub')
      const wizardActions = wizard.locator('[data-slot="wizard-actions"]')
      const backBefore = await requireBox(wizardActions.locator('button[type="button"]'))
      const nextBefore = await requireBox(wizardActions.locator('button[type="submit"]'))
      await wizardActions.locator('button[type="submit"]').tap()
      await expect(telemetry).toContainText('wizStep:1')
      const backAfter = await requireBox(wizard.getByRole('button', { name: 'Back', exact: true }))
      const nextAfter = await requireBox(wizardActions.locator('button[type="submit"]'))
      expect(Math.abs(backAfter.x - backBefore.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(backAfter.y - backBefore.y)).toBeLessThanOrEqual(1)
      expect(Math.abs(nextAfter.x - nextBefore.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(nextAfter.y - nextBefore.y)).toBeLessThanOrEqual(1)

      // A provider with a long name takes a second line inside its button.
      const longProvider = authSection.getByRole('button', { name: /Nordlicht/ })
      const fit = await longProvider.evaluate((button) => {
        const words = document.createRange()
        words.selectNodeContents(button)
        const [text, box] = [words.getBoundingClientRect(), button.getBoundingClientRect()]
        return { start: text.left - box.left, end: box.right - text.right, top: text.top - box.top, bottom: box.bottom - text.bottom }
      })
      for (const room of Object.values(fit)) expect(room).toBeGreaterThanOrEqual(0)

      // AuthForm mode switch tap + ContactForm empty validation tap.
      await authSection
        .locator('[data-slot="auth-form-other"]')
        .getByRole('button', { name: 'Create your account', exact: true })
        .tap()
      await expect(authSection.locator('[data-slot="auth-form"]')).toHaveAttribute('data-mode', 'signUp')

      await contactSection.getByRole('button', { name: 'Send message', exact: true }).tap()
      await expect(contactSection.getByText('Write your name.')).toBeVisible()

      // ColorMatch swatch tap and ThemeGallery tile tap.
      const colorGroup = colorMatchSection.getByRole('radiogroup', { name: 'Brand colour', exact: true })
      await colorGroup.locator('label[title="Emerald"]').tap()
      await expect(telemetry).toContainText(`seed:${COLORS[7]}`)

      const gallery = gallerySection.getByRole('radiogroup', { name: 'Workspace themes', exact: true })
      await gallery.getByRole('radio', { name: 'Brera', exact: true }).tap()
      await expect(gallery.getByRole('radio', { name: 'Brera', exact: true })).toHaveAttribute('aria-checked', 'true')
      await expect(telemetry).toContainText('theme:brera')
    })

    await test.step('44px touch targets, zero overflow and mobile touch audit pass in light LTR, dark LTR, light RTL and dark RTL', async () => {
      // Park focus on page heading before touch/contrast audit.
      await stage.getByRole('heading', { level: 1 }).tap()
      await waitFrames(page, 2)

      await expectZeroTriageOverflow(stage)
      await expectTriageTouchTargets(stage, 44)
      await expectCleanAudit(page, { touch: true })

      await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
      await waitFrames(page, 2)
      await expectZeroTriageOverflow(stage)
      await expectCleanAudit(page, { touch: true })

      await setBenchState(page, { scheme: 'light', dir: 'rtl' })
      await waitFrames(page, 2)
      await expectZeroTriageOverflow(stage)
      await expectTriageTouchTargets(stage, 44)
      await expectCleanAudit(page, { touch: true })

      await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
      await waitFrames(page, 2)
      await expectZeroTriageOverflow(stage)
      await expectTriageTouchTargets(stage, 44)
      await expectCleanAudit(page, { touch: true })
    })

    assertNoErrors()
  })
})
