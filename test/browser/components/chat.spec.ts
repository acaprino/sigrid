// Per-component Playwright E2E suite for `Chat`, `Conversation`, `VirtualConversation` (`../../src/virtual`),
// `Message`, `ResponseFeedback`, `PromptInput`, `PromptTemplate`, `ResponseStream`, `ModelSelector`,
// `ContextMeter`, `ResponseBranches`, `TokenAlternatives`, and `Suggestions` — supersedes `PromptInput`
// coverage in `test/prompt-input.test.tsx`, `ResponseStream` UI coverage in `test/response-stream.test.tsx`,
// chat composer focus halo coverage in `test/browser/swatches.spec.ts`, and `ResponseBranches` /
// `ModelSelector` / `ContextMeter` keyboard focus coverage in `test/browser/narrow-previews.spec.ts`.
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

const STREAM_TEXT_DONE = 'Ready to ship.\n```ts\nexport const flag = true\n```\n```\nplain snippet\n```'

type ClipboardSpyState = {
  writes: string[]
}

/** Stubs `navigator.clipboard.writeText` before page load so headless Chromium never blocks on clipboard prompts. */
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

/**
 * Verifies 44px coarse-pointer touch targets in `ModelSelector` + `ContextMeter` where Ark UI `<RadioGroup>`
 * uses visually-hidden 1x1 `<input type="radio">` elements backed by 44px `[data-slot="radio-group-item"]` rows.
 */
async function expectModelSectionTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      '[data-slot="radio-group-item"]:not([data-disabled]), button:not(:disabled), [role="combobox"]:not([aria-disabled="true"])',
    )
    for (const el of targets) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      const after = getComputedStyle(el, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      const labelEl = el.closest<HTMLElement>('label[data-part="item"]')
      const labelRect = labelEl ? labelEl.getBoundingClientRect() : null
      const rowTooSmall = labelRect !== null && (labelRect.width < min - 0.5 || labelRect.height < min - 0.5)
      if (hitW < min - 0.5 || hitH < min - 0.5 || rowTooSmall) {
        issues.push(`${labelEl?.textContent?.trim() ?? el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('Chat, Conversation, VirtualConversation, PromptInput, PromptTemplate, ResponseStream, ModelSelector, ContextMeter, ResponseBranches, TokenAlternatives and Suggestions', async ({ page }) => {
  test.slow()
  await installClipboardSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'chat')
  const telemetry = stage.getByTestId('chat-telemetry')

  const chatSection = stage.getByTestId('chat-section')
  const convSection = stage.getByTestId('conversation-section')
  const virtualSection = stage.getByTestId('virtual-conversation-section')
  const promptSection = stage.getByTestId('prompt-input-section')
  const marksRegion = promptSection.getByTestId('prompt-marks-region')
  const linesRegion = promptSection.getByTestId('prompt-lines-region')
  const templateSection = stage.getByTestId('prompt-template-section')
  const streamSection = stage.getByTestId('response-stream-section')
  const modelSection = stage.getByTestId('model-context-section')
  const branchSection = stage.getByTestId('response-branches-section')
  const tokenSection = stage.getByTestId('token-alternatives-section')
  const hilSection = stage.getByTestId('agent-chat-hil-section')

  // Strictly one h1 per view.
  await expect(stage.locator('h1')).toHaveCount(1)

  await test.step('Chat keeps full unclipped composer focus halo, fills via Suggestions, morphs Send/Stop in place (R14), votes, copies and retries', async () => {
    const messageBox = chatSection.getByRole('textbox', { name: 'Message', exact: true })
    const log = chatSection.getByRole('log', { name: 'Invoice assistant', exact: true })

    // Supersedes `test/browser/swatches.spec.ts`: chat composer keeps a crisp solid outline with >= 4px clearance inside its scrollable preview.
    await messageBox.click()
    await expect(messageBox).toBeFocused()
    await expect
      .poll(() =>
        messageBox.evaluate((textarea) => {
          const composer = textarea.closest('form')!
          const viewport = composer.closest('[aria-label="Chat preview"]')!
          const field = composer.getBoundingClientRect()
          const clip = viewport.getBoundingClientRect()
          const clearance = Math.min(
            field.left - clip.left,
            clip.right - field.right,
            field.top - clip.top,
            clip.bottom - field.bottom,
          )
          return getComputedStyle(composer).outlineStyle === 'solid' && clearance >= 4
        }),
      )
      .toBe(true)

    // Clicking a suggestion fills the composer and focuses it without sending yet.
    await chatSection.getByRole('button', { name: 'What is due this week?', exact: true }).click()
    await expect(messageBox).toHaveValue('What is due this week?')
    await expect(messageBox).toBeFocused()
    // Far from the limit the field shows no count.
    await expect(chatSection.locator('[data-slot="prompt-input-count"]')).toHaveCount(0)
    await expect(telemetry).toContainText('chatMsgs:4')

    // Send via Enter: Send button morphs to Stop in the exact same geometry (R14) and log marks `aria-busy="true"`.
    const actionBtn = chatSection.locator('[data-slot="prompt-input-button"]')
    const sendBox = (await actionBtn.boundingBox())!
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('chatMsgs:6')
    await expect(telemetry).toContainText('chatBusy:true')
    await expect(log).toHaveAttribute('aria-busy', 'true')
    await expect(actionBtn).toHaveAttribute('data-state', 'stop')
    await expect(actionBtn).toHaveAttribute('aria-label', 'Stop')
    const stopBox = (await actionBtn.boundingBox())!
    expect(Math.abs(stopBox.x - sendBox.x)).toBeLessThanOrEqual(2)
    expect(Math.abs(stopBox.y - sendBox.y)).toBeLessThanOrEqual(2)
    expect(Math.abs(stopBox.width - sendBox.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(stopBox.height - sendBox.height)).toBeLessThanOrEqual(1)

    // Completing the reply clears busy and renders markdown response.
    await chatSection.getByRole('button', { name: 'Finish chat reply', exact: true }).click()
    await expect(telemetry).toContainText('chatBusy:false')
    await expect(log).not.toHaveAttribute('aria-busy', 'true')
    await expect(actionBtn).toHaveAttribute('data-state', 'send')
    await expect(log).toContainText('Invoice 104 is due Friday')

    // Sending and clicking Stop immediately halts the busy state.
    await messageBox.fill('Check overdue reminders')
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('chatBusy:true')
    await actionBtn.click()
    await expect(telemetry).toContainText('chatBusy:false')
    await expect(telemetry).toContainText('chatStops:1')

    // Retrying the failed turn invokes `onRetry` and replaces the error Note.
    await expect(log).toContainText('The reminder was not sent')
    await log.locator('[data-slot="note"]').getByRole('button', { name: 'Try again', exact: true }).click()
    await expect(telemetry).toContainText('chatRetries:1')
    await expect(log).toContainText('Reminder queued for invoice 104.')

    // Retractable voting & Copy on completed assistant message.
    const firstAssistant = log.locator('article[data-from="assistant"]').first()
    const goodBtn = firstAssistant.getByRole('button', { name: 'Good answer', exact: true })
    await expect(goodBtn).toHaveAttribute('aria-pressed', 'false')
    await goodBtn.click()
    await expect(goodBtn).toHaveAttribute('aria-pressed', 'true')
    await goodBtn.click()
    await expect(goodBtn).toHaveAttribute('aria-pressed', 'false')

    await clearClipboardWrites(page)
    await firstAssistant.getByRole('button', { name: 'Copy', exact: true }).click()
    await expect.poll(() => getClipboardWrites(page)).toHaveLength(1)
    expect((await getClipboardWrites(page))[0]).toContain('Two invoices are open:')
  })

  await test.step('Chat stands its field in the column of the thread, keeps the focus ring inside the field and shows the count and the divider only when they serve', async () => {
    const messageBox = chatSection.getByRole('textbox', { name: 'Message', exact: true })
    const actionBtn = chatSection.locator('[data-slot="prompt-input-button"]')
    const count = chatSection.locator('[data-slot="prompt-input-count"]')
    const row = chatSection.locator('[data-slot="prompt-input-row"]')

    // On a wide page and in a narrow pane the edges of the field are those of the messages, and the column is centred,
    // with the bar of a scrolling thread and without it.
    for (const width of [1408, 900, 390]) {
      await setStageWidth(page, width)
      for (const overflow of ['scroll', 'hidden']) {
        const edges = await chatSection.locator('[data-slot="chat"]').evaluate((chat, overflowY) => {
          const thread = chat.querySelector<HTMLElement>('[data-slot="conversation-thread"]')!
          thread.style.overflowY = overflowY
          const content = chat.querySelector('[data-slot="conversation-content"]')!
          const style = getComputedStyle(content)
          const box = content.getBoundingClientRect()
          const field = chat.querySelector('[data-slot="prompt-input"]')!.getBoundingClientRect()
          const host = chat.getBoundingClientRect()
          const measured = {
            start: field.left - (box.left + parseFloat(style.paddingLeft)),
            end: field.right - (box.right - parseFloat(style.paddingRight)),
            centre: (field.left + field.right - host.left - host.right) / 2,
            width: field.width,
            sideways: thread.scrollWidth - thread.clientWidth,
            clear: thread.getBoundingClientRect().left + thread.clientLeft + thread.clientWidth - (box.right - parseFloat(style.paddingRight)),
          }
          thread.style.overflowY = ''
          return measured
        }, overflow)
        const where = `at ${width}px with overflow ${overflow}`
        expect(Math.abs(edges.start), `start edge ${where}`).toBeLessThanOrEqual(0.5)
        expect(Math.abs(edges.end), `end edge ${where}`).toBeLessThanOrEqual(0.5)
        expect(Math.abs(edges.centre), `centre ${where}`).toBeLessThanOrEqual(0.5)
        expect(edges.sideways, `no sideways scroll ${where}`).toBe(0)
        expect(edges.clear, `the bar covers no words ${where}`).toBeGreaterThanOrEqual(0)
        expect(edges.width).toBeGreaterThan(280)
        expect(edges.width).toBeLessThanOrEqual(768)
      }
    }
    await setStageWidth(page, null)

    // The ring stays within the field's box, so a page that scrolls cannot cut it on one side.
    await messageBox.click()
    const ring = await chatSection.locator('[data-slot="prompt-input"]').evaluate((field) => {
      const style = getComputedStyle(field)
      return { style: style.outlineStyle, width: parseFloat(style.outlineWidth), outset: parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset) }
    })
    expect(ring).toEqual({ style: 'solid', width: 2, outset: 0 })

    // With no tools of the app the button stands under the text with no line over it (`AgentSteering` has a tool, and the line).
    await expect(row).toHaveCSS('border-top-width', '0px')

    // The count comes in over the last fifth, moves nothing, and goes with the text.
    await messageBox.fill('a'.repeat(191))
    await expect(count).toHaveCount(0)
    const before = (await actionBtn.boundingBox())!
    await page.keyboard.type('a')
    await expect(count).toHaveText('192/240')
    const after = (await actionBtn.boundingBox())!
    expect(after).toEqual(before)
    await messageBox.fill('')
    await expect(count).toHaveCount(0)
  })

  await test.step('Standalone Conversation stick-to-end, Message avatar/actions, ResponseFeedback and Suggestions work', async () => {
    const thread = convSection.getByRole('log', { name: 'Standalone thread', exact: true })
    const latestBtn = convSection.getByRole('button', { name: 'Go to the latest message', exact: true })

    // Starts at bottom: latest button hidden; scrolling to top reveals it and clicking returns to end + focuses log.
    await expect(latestBtn).toHaveCount(0)
    await thread.evaluate((el) => {
      el.scrollTop = 0
      el.dispatchEvent(new Event('scroll'))
    })
    await expect(latestBtn).toBeVisible()
    await latestBtn.click()
    await expect(latestBtn).toHaveCount(0)
    await expect(thread).toBeFocused()

    // Message avatar, retry action, standalone ResponseFeedback, and standalone Suggestions.
    await expect(convSection.locator('[data-slot="message-avatar"]').first()).toBeVisible()
    await convSection.getByRole('button', { name: 'Try again', exact: true }).click()
    await expect(telemetry).toContainText('standaloneRetry:1')

    const feedbackRow = convSection.getByTestId('standalone-feedback-row')
    const upBtn = feedbackRow.getByRole('button', { name: 'Good answer', exact: true })
    const downBtn = feedbackRow.getByRole('button', { name: 'Bad answer', exact: true })
    await upBtn.click()
    await expect(upBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('standaloneVote:up')
    await downBtn.click()
    await expect(downBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(upBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('standaloneVote:down')
    await downBtn.click()
    await expect(downBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('standaloneVote:none')

    await convSection.getByRole('button', { name: 'Summarize blockers', exact: true }).click()
    await expect(telemetry).toContainText('suggestion:f1')
  })

  await test.step('VirtualConversation windows 120 turns, opens at end, supports imperative jump/start/end and sticks to new turns', async () => {
    const vlog = virtualSection.getByRole('log', { name: 'Archived conversation', exact: true })
    const latestBtn = virtualSection.getByRole('button', { name: 'Go to the latest message', exact: true })

    // Opens at the latest turn while mounting only a small window of DOM nodes.
    await expect(vlog).toContainText('Virtual turn #120')
    const mountedCount = await vlog.locator('article[data-slot="message"]').count()
    expect(mountedCount).toBeGreaterThan(0)
    expect(mountedCount).toBeLessThan(40)

    // Scroll to start pauses live announcements (`aria-live="off"`) and reveals the latest button.
    await virtualSection.getByRole('button', { name: 'Scroll to start', exact: true }).click()
    await expect(vlog).toContainText('Virtual turn #1')
    await expect(vlog).toHaveAttribute('aria-live', 'off')
    await expect(latestBtn).toBeVisible()

    // Jump to index 39 (#40) renders turn #40.
    await virtualSection.getByRole('button', { name: 'Jump to #40', exact: true }).click()
    await expect(vlog).toContainText('Virtual turn #40')

    // Go to latest message returns to #120, clears `aria-live="off"`, focuses log, and follows appended turns.
    await latestBtn.click()
    await expect(vlog).toContainText('Virtual turn #120')
    await expect(vlog).not.toHaveAttribute('aria-live', 'off')
    await expect(vlog).toBeFocused()

    await virtualSection.getByRole('button', { name: 'Append virtual turn', exact: true }).click()
    await expect(telemetry).toContainText('vCount:121')
    await expect(vlog).toContainText('Virtual turn #121')
  })

  await test.step('PromptInput covers marks/mirror overlay, enter="newline", Ctrl+Enter, Ctrl+Shift+Enter, IME/repeat guards, empty guard and readOnly', async () => {
    const marksBox = marksRegion.getByRole('textbox', { name: 'Marked message', exact: true })
    const mirror = marksRegion.locator('[data-slot="prompt-input-mirror"]')

    // Starts with empty marks array: mirror is mounted with `aria-hidden="true"`.
    await expect(mirror).toHaveAttribute('aria-hidden', 'true')
    await expect(mirror.locator('[data-slot="prompt-input-mark"]')).toHaveCount(0)

    // Record exact DOM textarea node identity before switching to populated marks.
    await marksBox.evaluate((el) => {
      ;(window as unknown as { __marksTextareaRef?: Element }).__marksTextareaRef = el
    })
    await marksRegion.getByRole('button', { name: 'Marks: mixed', exact: true }).click()

    const sameElement = await marksBox.evaluate(
      (el) => el === (window as unknown as { __marksTextareaRef?: Element }).__marksTextareaRef,
    )
    expect(sameElement).toBe(true)

    const markAttrs = await mirror.locator('[data-slot="prompt-input-mark"]').evaluateAll((nodes) =>
      nodes.map((node) => ({
        text: node.textContent,
        ownColor: node.getAttribute('data-own-color'),
        hue: node.getAttribute('data-hue'),
        markDot: (node as HTMLElement).style.getPropertyValue('--mark-dot'),
      })),
    )
    expect(markAttrs).toEqual([
      { text: 'Call', ownColor: 'given', hue: null, markDot: '#00857a' },
      { text: 'Ada', ownColor: 'hue', hue: 'blue', markDot: '' },
      { text: 'tomorrow', ownColor: null, hue: null, markDot: '' },
    ])
    expect(await mirror.evaluate((el) => el.textContent)).toBe('Call Ada tomorrow\n\u200b')

    // Clipped marks drop out-of-range pieces and omit trailing zero-width space when text does not end with newline.
    await marksRegion.getByRole('button', { name: 'Marks: clipped', exact: true }).click()
    await expect(mirror.locator('[data-slot="prompt-input-mark"]')).toHaveText(['Call'])
    expect(await mirror.evaluate((el) => el.textContent)).toBe('Call')

    // Removing marks (`undefined`) unmounts the mirror cleanly.
    await marksRegion.getByRole('button', { name: 'Marks: none', exact: true }).click()
    await expect(mirror).toHaveCount(0)

    // `enter="newline"` field: `aria-describedby`, Enter/Shift+Enter make newlines, IME/repeat ignored, Ctrl+Enter sends, Ctrl+Shift+Enter sends immediately.
    const linesBox = linesRegion.getByRole('textbox', { name: 'Line message', exact: true })
    const linesSend = linesRegion.getByRole('button', { name: 'Send', exact: true })
    await expect(linesBox).toHaveAttribute('aria-describedby', 'capture-keys')
    await expect(linesBox).toHaveValue('Buy milk')

    // Enter and Shift+Enter insert newlines without submitting; IME keyCode 229 and key repeat do not submit.
    const guardResults = await linesBox.evaluate((el) => {
      const dispatch = (init: KeyboardEventInit & { keyCode?: number }) => {
        const ev = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
        if (init.keyCode !== undefined) {
          Object.defineProperty(ev, 'keyCode', { value: init.keyCode })
        }
        return el.dispatchEvent(ev)
      }
      return {
        enterAllowed: dispatch({ key: 'Enter' }),
        shiftEnterAllowed: dispatch({ key: 'Enter', shiftKey: true }),
        imeAllowed: dispatch({ key: 'Enter', ctrlKey: true, keyCode: 229 }),
        repeatAllowed: dispatch({ key: 'Enter', ctrlKey: true, repeat: true }),
      }
    })
    expect(guardResults).toEqual({
      enterAllowed: true,
      shiftEnterAllowed: true,
      imeAllowed: true,
      repeatAllowed: false,
    })
    await expect(telemetry).toContainText('linesSub:none')

    // Real Enter adds a newline without submitting.
    await linesBox.click()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(linesBox).toHaveValue('Buy milk\n')
    await expect(telemetry).toContainText('linesSub:none')

    // Ctrl+Enter submits trimmed text and clears the field.
    await page.keyboard.press('Control+Enter')
    await expect(telemetry).toContainText('linesSub:Buy milk')
    await expect(linesBox).toHaveValue('')

    // Empty / whitespace submit guard keeps Send disabled and ignores Ctrl+Enter.
    await expect(linesSend).toBeDisabled()
    await linesBox.fill('   ')
    await expect(linesSend).toBeDisabled()
    await page.keyboard.press('Control+Enter')
    await expect(telemetry).toContainText('linesSub:Buy milk')

    // Ctrl+Shift+Enter (or Meta+Shift+Enter) triggers `onSubmitNow` with trimmed multiline text without calling `onSubmit`.
    await linesBox.fill('Call Ada\nPay rent\n')
    await page.keyboard.press('Control+Shift+Enter')
    await expect(telemetry).toContainText('linesNow:Call Ada\\nPay rent')
    await expect(telemetry).toContainText('linesSub:Buy milk ')
    await expect(linesBox).toHaveValue('')

    // `readOnly`: text remains visible, Send button disables, and Ctrl+Enter does not submit.
    await linesBox.fill('Pay rent')
    await linesRegion.getByRole('button', { name: 'Toggle read-only', exact: true }).click()
    await expect(linesBox).toHaveAttribute('readonly', '')
    await expect(linesSend).toBeDisabled()
    await linesBox.focus()
    await page.keyboard.press('Control+Enter')
    await expect(telemetry).toContainText('linesSub:Buy milk ')
    await expect(telemetry).toContainText('linesNow:Call Ada\\nPay rent')
    await linesRegion.getByRole('button', { name: 'Toggle read-only', exact: true }).click()
  })

  await test.step('PromptTemplate updates repeated variables literally, disables actions when empty, uses and copies prompt', async () => {
    const docInput = templateSection.getByRole('textbox', { name: /Document/ })
    const audienceInput = templateSection.getByRole('textbox', { name: /Audience/ })
    const useBtn = templateSection.getByRole('button', { name: 'Use prompt', exact: true })
    const copyBtn = templateSection.getByRole('button', { name: 'Copy', exact: true })

    await expect(templateSection).toContainText('Summarize Print estimate for the publisher. Quote Print estimate when giving figures.')

    // Values containing `$` and `{{...}}` stay literal and update every repeated placeholder.
    await docInput.fill('Budget $100 {{raw}}')
    await expect(templateSection).toContainText(
      'Summarize Budget $100 {{raw}} for the publisher. Quote Budget $100 {{raw}} when giving figures.',
    )

    // Clearing a required variable disables Use prompt and Copy.
    await audienceInput.fill('')
    await expect(useBtn).toBeDisabled()
    await expect(copyBtn).toBeDisabled()

    await audienceInput.fill('finance team')
    await expect(useBtn).toBeEnabled()
    await useBtn.click()
    const expectedPrompt = 'Summarize Budget $100 {{raw}} for finance team. Quote Budget $100 {{raw}} when giving figures.'
    await expect(templateSection.getByTestId('prompt-template-output')).toHaveText(`Used: ${expectedPrompt}`)

    await clearClipboardWrites(page)
    await copyBtn.click()
    await expect.poll(() => getClipboardWrites(page)).toEqual([expectedPrompt])
  })

  await test.step('ResponseStream drives all 4 states, steer chips overflow/remove, Esc guards, bend divider, Dismiss, late error, Copy/Regenerate and Italian words', async () => {
    const enHost = streamSection.getByTestId('response-stream-en')
    const article = enHost.getByRole('article', { name: 'Atlas answer', exact: true })

    // Streaming state: aria-busy, Writing label, caret, hue-colored agent mark, half-word buffering.
    await expect(article).toHaveAttribute('data-status', 'streaming')
    await expect(article).toHaveAttribute('aria-busy', 'true')
    await expect(article.getByText('Writing', { exact: true })).toBeVisible()
    await expect(article.locator('[data-slot="response-stream-caret"]')).toBeVisible()
    await expect(article.locator('[data-slot="response-stream-mark"]')).toHaveAttribute('data-own-color', 'hue')

    await streamSection.getByRole('button', { name: 'Append partial word', exact: true }).click()
    await expect(article.locator('[data-slot="response-stream-p"]')).not.toContainText('slo')

    // Steer / queued chips: 3 visible (Steer, Next, Queued), 4th folded behind `+ 1 more`, expand & remove work.
    const chipList = article.getByRole('list', { name: 'Sent while it writes', exact: true })
    await expect(chipList.getByRole('listitem')).toHaveCount(3)
    await expect(chipList.getByText('Steer', { exact: true })).toBeVisible()
    await expect(chipList.getByText('Next', { exact: true })).toBeVisible()
    await expect(chipList.getByText('Queued', { exact: true })).toBeVisible()

    const moreChipsBtn = article.getByRole('button', { name: '+ 1 more', exact: true })
    await moreChipsBtn.click()
    await expect(chipList.getByRole('listitem')).toHaveCount(4)
    await expect(article.getByRole('button', { name: 'Show fewer', exact: true })).toHaveAttribute('aria-expanded', 'true')

    await chipList.getByRole('button', { name: 'Remove “Keep it shorter”', exact: true }).click()
    await expect(telemetry).toContainText('sRemoved:s1')
    await expect(chipList.getByRole('listitem')).toHaveCount(3)

    // Esc does NOT stop while an open modal dialog exists in the document.
    await streamSection.getByRole('button', { name: 'Open guard modal', exact: true }).click()
    const modal = page.getByRole('dialog', { name: 'Settings modal' })
    await expect(modal).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(modal).toBeHidden()
    await expect(telemetry).toContainText('sStops:0')
    await expect(article).toHaveAttribute('data-status', 'streaming')

    // Esc inside a focused text input does NOT stop the stream.
    const draftBox = streamSection.getByRole('textbox', { name: 'Draft box', exact: true })
    await draftBox.focus()
    await page.keyboard.press('Escape')
    await expect(telemetry).toContainText('sStops:0')
    await expect(article).toHaveAttribute('data-status', 'streaming')

    // Esc from focused Stop button DOES stop, renders bend & Stopped divider, announces status, and hands focus to Continue.
    const stopBtn = article.getByRole('button', { name: /Stop/ })
    await stopBtn.focus()
    await page.keyboard.press('Escape')
    await expect(telemetry).toContainText('sStops:1')
    await expect(article).toHaveAttribute('data-status', 'stopped')
    await expect(article).not.toHaveAttribute('aria-busy', 'true')
    await expect(article.locator('[data-slot="response-stream-caret"]')).toHaveCount(0)
    await expect(article.getByRole('separator', { name: 'Changed course: Keep it shorter', exact: true })).toBeVisible()
    await expect(article.getByText('Stopped', { exact: true })).toBeVisible()
    await expect(article.locator('[data-slot="response-stream-sr-status"]')).toHaveText('Answer stopped')

    const continueBtn = article.getByRole('button', { name: 'Continue', exact: true })
    await expect(continueBtn).toBeFocused()
    await continueBtn.click()
    await expect(telemetry).toContainText('sCont:1')
    await article.getByRole('button', { name: 'Dismiss', exact: true }).click()
    await expect(telemetry).toContainText('sDismiss:1')

    // Failed state: entering failed without error announces generic failure; late-arriving error re-announces the reason.
    await streamSection.getByRole('button', { name: 'Stream: failed', exact: true }).click()
    await expect(article).toHaveAttribute('data-status', 'failed')
    await expect(article.locator('[data-slot="response-stream-sr-status"]')).toHaveText('Answer failed')

    await streamSection.getByRole('button', { name: 'Stream: late error', exact: true }).click()
    await expect(article.getByText('Failed', { exact: true })).toBeVisible()
    await expect(article.getByText('Rate limit – the model is busy.', { exact: true })).toBeVisible()
    await expect(article.locator('[data-slot="response-stream-sr-status"]')).toHaveText(
      'Answer failed – Rate limit – the model is busy.',
    )
    await article.getByRole('button', { name: 'Retry', exact: true }).click()
    await expect(telemetry).toContainText('sRetry:1')

    // Done state: fenced code blocks get language/fallback aria-labels, meta renders, Copy & Regenerate work.
    await streamSection.getByRole('button', { name: 'Stream: done', exact: true }).click()
    await expect(article).toHaveAttribute('data-status', 'done')
    const codePres = article.locator('[data-slot="response-stream-code"] pre')
    await expect(codePres).toHaveCount(2)
    await expect(codePres.nth(0)).toHaveAttribute('aria-label', 'ts')
    await expect(codePres.nth(1)).toHaveAttribute('aria-label', 'Code')
    await expect(article.locator('[data-slot="response-stream-meta"]')).toContainText('6.4s · 182 tokens')
    await expect(article.locator('[data-slot="response-stream-sr-status"]')).toHaveText('Answer finished')

    await clearClipboardWrites(page)
    await article.getByRole('button', { name: 'Copy answer', exact: true }).click()
    await expect.poll(() => getClipboardWrites(page)).toEqual([STREAM_TEXT_DONE])
    await expect(telemetry).toContainText(`sCopiedLen:${STREAM_TEXT_DONE.length}`)

    await article.getByRole('button', { name: 'Regenerate answer', exact: true }).click()
    await expect(telemetry).toContainText('sRegen:1')

    // Italian localization via `WordsProvider` + `ITALIAN_WORDS`.
    const itArticle = streamSection.getByTestId('response-stream-it').getByRole('article', { name: 'Risposta di Atlas', exact: true })
    await expect(itArticle.getByText('Scrive', { exact: true })).toBeVisible()
    const itStopBtn = itArticle.getByRole('button', { name: /Interrompi/ })
    await expect(itStopBtn).toBeVisible()
    await itStopBtn.click()
    await expect(telemetry).toContainText('itStops:1')

    // Return to streaming before ultra-narrow 240px sweep (see ResponseStreamFooter flex-wrap quirk in done state).
    await streamSection.getByRole('button', { name: 'Stream: streaming', exact: true }).click()
  })

  await test.step('ModelSelector maps reasoning effort via ArrowDown and ContextMeter returns focus to meter on Compact', async () => {
    // Supersedes `test/browser/narrow-previews.spec.ts` ModelSelector + ContextMeter assertions.
    const readerRadio = modelSection.getByRole('radio', { name: /Reader/ })
    await expect(readerRadio).toBeChecked()
    await expect(modelSection.getByRole('button', { name: 'Thorough', exact: true })).toHaveAttribute('aria-pressed', 'true')

    await readerRadio.focus()
    await page.keyboard.press('ArrowDown')
    await expect(modelSection.getByRole('radio', { name: /Editor/ })).toBeChecked()
    await expect(modelSection.getByRole('button', { name: 'Deep', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('model:editor:deep')

    // Model without configurable efforts hides the effort control cleanly.
    await page.keyboard.press('ArrowDown')
    await expect(modelSection.getByRole('radio', { name: /Local/ })).toBeChecked()
    await expect(modelSection.getByRole('group', { name: 'Reasoning effort' })).toHaveCount(0)
    await expect(telemetry).toContainText('model:local:none')

    // Return to Editor and press Enter on Compact context: focus returns to the meter role.
    await page.keyboard.press('ArrowUp')
    await expect(modelSection.getByRole('radio', { name: /Editor/ })).toBeChecked()
    const compactBtn = modelSection.getByRole('button', { name: 'Compact context', exact: true })
    await compactBtn.focus()
    await page.keyboard.press('Enter')
    await expect(compactBtn).toHaveCount(0)
    await expect(modelSection.getByRole('meter', { name: 'Tokens', exact: true })).toBeFocused()
    await expect(telemetry).toContainText('compact:true')

    // Over-limit state displays destructive Over limit status, then resets cleanly.
    await modelSection.getByRole('button', { name: 'Toggle over-limit', exact: true }).click()
    await expect(modelSection.getByRole('status')).toContainText('Over limit')
    await modelSection.getByRole('button', { name: 'Reset context', exact: true }).click()
    await expect(modelSection.getByRole('status')).toContainText('Available')
  })

  await test.step('ResponseBranches returns focus at branch boundaries, persists per-branch feedback and copies active draft', async () => {
    // Supersedes `test/browser/narrow-previews.spec.ts` ResponseBranches assertion.
    const prevBtn = branchSection.getByRole('button', { name: 'Previous version', exact: true })
    const nextBtn = branchSection.getByRole('button', { name: 'Next version', exact: true })
    const versionStatus = branchSection.getByRole('status').filter({ hasText: 'Version' })
    await expect(versionStatus).toContainText('2 / 3')

    // Advancing to the last branch disables Next and returns focus to Previous.
    await nextBtn.focus()
    await page.keyboard.press('Enter')
    await expect(versionStatus).toContainText('3 / 3')
    await expect(nextBtn).toBeDisabled()
    await expect(prevBtn).toBeFocused()

    // Stepping back to the first branch disables Previous and returns focus to Next.
    await page.keyboard.press('Enter')
    await expect(versionStatus).toContainText('2 / 3')
    await page.keyboard.press('Enter')
    await expect(versionStatus).toContainText('1 / 3')
    await expect(prevBtn).toBeDisabled()
    await expect(nextBtn).toBeFocused()

    // Per-branch feedback persists independently and Copy copies the active branch text.
    const goodBtn = branchSection.getByRole('button', { name: 'Good answer', exact: true })
    await goodBtn.click()
    await expect(goodBtn).toHaveAttribute('aria-pressed', 'true')
    await nextBtn.click()
    await expect(goodBtn).toHaveAttribute('aria-pressed', 'false')
    await prevBtn.click()
    await expect(goodBtn).toHaveAttribute('aria-pressed', 'true')

    await clearClipboardWrites(page)
    await branchSection.getByRole('button', { name: 'Copy', exact: true }).click()
    await expect.poll(() => getClipboardWrites(page)).toEqual([
      'Night Atlas launches on 16 May at 18:30. Seats are limited to 70.',
    ])

    // With ten versions or more, Next stays under the pointer as the count takes a second digit.
    const moreBtn = branchSection.getByRole('button', { name: 'Nine more versions', exact: true })
    await moreBtn.click()
    for (let version = 1; version < 9; version++) await nextBtn.click()
    await expect(versionStatus).toContainText('9 / 12')
    const nextAt = (await nextBtn.boundingBox())!.x
    await nextBtn.click()
    await expect(versionStatus).toContainText('10 / 12')
    expect((await nextBtn.boundingBox())!.x).toBeCloseTo(nextAt, 0)
    for (let version = 10; version > 1; version--) await prevBtn.click()
    await moreBtn.click()
    await expect(versionStatus).toContainText('1 / 3')
  })

  await test.step('TokenAlternatives swaps inline alternatives, copies resolved sentence and focuses Copy on Reset', async () => {
    const toneTrigger = tokenSection.getByRole('combobox', { name: 'Tone', exact: true })
    const copyBtn = tokenSection.getByRole('button', { name: 'Copy', exact: true })
    const resetBtn = tokenSection.getByRole('button', { name: 'Reset', exact: true })
    const output = tokenSection.getByTestId('token-alternatives-output')

    await expect(resetBtn).toBeDisabled()
    await expect(output).toHaveText('Our first edition includes 800 copies of Night Atlas.')

    await toneTrigger.click()
    const inauguralOption = page.getByRole('option', { name: /inaugural/ })
    await expect(inauguralOption).toContainText('31%')
    await inauguralOption.click()

    const updatedSentence = 'Our inaugural edition includes 800 copies of Night Atlas.'
    await expect(output).toHaveText(updatedSentence)
    await expect(resetBtn).toBeEnabled()

    await clearClipboardWrites(page)
    await copyBtn.click()
    await expect.poll(() => getClipboardWrites(page)).toEqual([updatedSentence])

    await resetBtn.click()
    await expect(output).toHaveText('Our first edition includes 800 copies of Night Atlas.')
    await expect(resetBtn).toBeDisabled()
    await expect(copyBtn).toBeFocused()
  })

  await test.step('Agent Chat coordinates ChainOfThought, while-busy steering/queueing (R14), HIL Inquiry (text, multi-choice + custom, >5 Select, Skip & Change) and Italian words', async () => {
    const hilChatRegion = hilSection.getByTestId('hil-chat-region')
    const hilLog = hilChatRegion.getByRole('log', { name: 'Rollout agent', exact: true })

    // Settled ChainOfThought starts closed behind its summary row and expands on click to reveal steps and source badges.
    const cotTrigger = hilLog.getByRole('button', { name: /Thought through 2 steps\s+2 s/ })
    await expect(cotTrigger).toHaveAttribute('aria-expanded', 'false')
    await cotTrigger.click()
    await expect(cotTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(hilLog).toContainText('roadmap-q3')

    // Free-text HIL Inquiry: suggestion chip fills input, Skip settles into status line, Change re-opens and focuses input, Enter submits and resumes turn.
    const inquiryCard = hilLog.locator('[data-slot="inquiry"]')
    await expect(inquiryCard).toHaveAttribute('data-state', 'asking')
    await inquiryCard.getByRole('button', { name: 'Eng leads', exact: true }).click()
    const inquiryInput = inquiryCard.getByRole('textbox', { name: 'Who is the primary audience?', exact: true })
    await expect(inquiryInput).toHaveValue('Eng leads')

    await inquiryCard.getByRole('button', { name: 'Skip', exact: true }).click()
    await expect(telemetry).toContainText('hilSkip:1')
    await expect(inquiryCard).toHaveAttribute('data-state', 'skipped')
    await expect(inquiryCard.getByRole('status')).toHaveText('Skipped')

    await inquiryCard.getByRole('button', { name: 'Change', exact: true }).click()
    await expect(inquiryCard).toHaveAttribute('data-state', 'asking')
    const reopenedInput = inquiryCard.getByRole('textbox', { name: 'Who is the primary audience?', exact: true })
    await expect(reopenedInput).toHaveValue('Eng leads')
    await expect(reopenedInput).toBeFocused()
    await reopenedInput.fill('Platform directors')
    await reopenedInput.press('Enter')
    await expect(telemetry).toContainText('hilAns:1')
    await expect(inquiryCard).toHaveAttribute('data-state', 'answered')
    await expect(inquiryCard.getByRole('status')).toHaveText('Platform directors')
    await expect(hilLog).toContainText('Brief tailored for Platform directors.')

    // Chronological order: settled Inquiry receipt sits above the resumed prose answer.
    const receiptPrecedesProse = await hilLog.evaluate((logEl) => {
      const receipt = logEl.querySelector('[data-slot="inquiry"]')!
      const prose = logEl.querySelector('[data-slot="markdown"]')!
      return receipt.getBoundingClientRect().bottom <= prose.getBoundingClientRect().top + 2
    })
    expect(receiptPrecedesProse).toBe(true)

    // Scroll thread to top so `away` activates, then send a new turn: Chat automatically re-anchors to the bottom.
    await hilLog.evaluate((el) => {
      el.scrollTop = 0
      el.dispatchEvent(new Event('scroll'))
    })
    const composer = hilChatRegion.getByRole('textbox', { name: 'Message', exact: true })
    const endBtn = hilChatRegion.locator('[data-slot="prompt-input-button"]')
    const sendRect = (await endBtn.boundingBox())!
    await composer.fill('Generate regional rollout matrix')
    await composer.press('Enter')
    await expect(telemetry).toContainText('hilBusy:true')
    await expect(endBtn).toHaveAttribute('data-state', 'stop')
    await expect(hilChatRegion.getByRole('button', { name: 'Go to the latest message', exact: true })).toHaveCount(0)

    // Active ChainOfThought opens automatically while busy and displays the running step in its summary.
    const liveCot = hilLog.locator('[data-slot="chain-of-thought"][data-busy]')
    await expect(liveCot).toContainText('Thinking')
    await expect(liveCot).toContainText('Draft rollout matrix')

    // Typing while busy leaves the Stop button fixed at the exact same inline-end coordinates (R14) and exposes shortcut metadata on Now & Queue.
    await composer.fill('Add EU latency numbers')
    await expect(hilChatRegion.locator('[data-slot="prompt-input-steer"]')).toHaveAttribute('aria-keyshortcuts', /Control\+Enter/)
    await expect(hilChatRegion.locator('[data-slot="prompt-input-queue"]')).toHaveAttribute('aria-keyshortcuts', 'Enter')
    const stopWithSteerToolsRect = (await endBtn.boundingBox())!
    expect(Math.abs(stopWithSteerToolsRect.x - sendRect.x)).toBeLessThanOrEqual(2)
    expect(Math.abs(stopWithSteerToolsRect.y - sendRect.y)).toBeLessThanOrEqual(2)

    // Enter while busy queues the follow-up message into the chips bar; clicking Now promotes it to an immediate steer and draws an inline bend divider.
    await composer.press('Enter')
    await expect(telemetry).toContainText('hilQ:1')
    const chipList = hilChatRegion.getByRole('list', { name: 'Sent while it writes', exact: true })
    await expect(chipList).toContainText('Next')
    await expect(chipList).toContainText('Add EU latency numbers')
    await chipList.getByRole('button', { name: 'Apply now: Add EU latency numbers', exact: true }).click()
    await expect(telemetry).toContainText('hilSt:1')
    await expect(hilLog.locator('[data-slot="response-stream-bend"]')).toContainText('Steered · Add EU latency numbers')

    // Ctrl+Enter while busy steers immediately without queueing first; Stop halts the busy turn.
    await composer.fill('Keep table under 5 rows')
    await page.keyboard.press('Control+Enter')
    await expect(telemetry).toContainText('hilSt:2')
    await endBtn.click()
    await expect(telemetry).toContainText('hilBusy:false')
    await expect(telemetry).toContainText('hilStop:1')

    // Standalone multi-choice Inquiry with Other… custom answer + >5 single-choice Select compaction.
    const choiceArea = hilSection.getByTestId('hil-standalone-choices')
    const multiCard = choiceArea.locator('[data-slot="inquiry"]').first()
    await multiCard.getByText('Other…', { exact: true }).click()
    const customBox = multiCard.locator('[data-slot="inquiry-custom-input"]')
    await expect(customBox).toBeVisible()
    // Cannot submit while Other… is checked with empty text.
    await expect(multiCard.locator('[data-slot="inquiry-submit"]')).toBeDisabled()
    await customBox.fill('Manual DBA sign-off')
    await customBox.press('Enter')
    await expect(multiCard).toHaveAttribute('data-state', 'answered')
    await expect(multiCard.getByRole('status')).toContainText('Canary 5 %, Manual DBA sign-off')

    // >5 options single-choice Inquiry renders a compact Select combobox.
    const regionCard = choiceArea.locator('[data-slot="inquiry"]').nth(1)
    await regionCard.locator('[data-slot="inquiry-submit"]').click()
    await expect(regionCard.getByRole('status')).toHaveText('EU Central')
    await regionCard.getByRole('button', { name: 'Change' }).click()
    await regionCard.getByRole('combobox', { name: 'Choose target region', exact: true }).click()
    await page.getByRole('option', { name: 'EU South', exact: true }).click()
    await regionCard.locator('[data-slot="inquiry-submit"]').click()
    await expect(telemetry).toContainText('reg:set')
    await expect(regionCard.getByRole('status')).toHaveText('EU South')

    const partial = hilSection.getByTestId('hil-partial-handlers')
    await expect(partial.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled()
    await expect(partial.getByRole('button', { name: 'Approve', exact: true })).toBeDisabled()
    await expect(partial.getByRole('button', { name: 'Decline', exact: true })).toBeEnabled()
    await expect(partial.locator('[data-slot="chain-of-thought"][data-busy]')).toHaveCount(0)

    // Italian WordsProvider localization for ChainOfThought and Inquiry.
    const itArea = hilSection.getByTestId('hil-italian')
    await expect(itArea.getByRole('button', { name: /Ragionamento in 2 passaggi\s+3 s/ })).toBeVisible()
    await itArea.getByRole('button', { name: 'Salta', exact: true }).click()
    await expect(telemetry).toContainText('itInq:set')
    await expect(itArea.getByRole('status')).toHaveText('Saltato')
  })

  await test.step('App cards, clipboard, stable turns and receipts stay in order', async () => {
    const bench = stage.getByTestId('parts-bench')
    const body = bench.locator('[data-slot="message-body"]')
    const order = () => body.locator(':scope > :not(.sr-only)').evaluateAll(nodes =>
      nodes.map(node => node.getAttribute('data-request-id') ?? node.textContent))
    const expected = ['Offer', '2', 'Includes delivery', '4', '5']
    await expect.poll(order).toEqual(expected)
    await expect(bench).toContainText('ordered/5')
    await expect(bench).not.toContainText('private value')
    await expect(bench.getByRole('button', { name: 'Try again' })).toHaveCount(0)
    await clearClipboardWrites(page)
    await bench.getByRole('button', { name: 'Copy', exact: true }).click()
    await expect.poll(() => getClipboardWrites(page)).toEqual(['Offer\n\nTotal 25\n\nIncludes delivery'])
    const estimate = bench.getByRole('group', { name: 'Estimate' })
    const before = await estimate.innerText()
    await estimate.getByLabel('Reference').fill('retain')
    await bench.getByRole('textbox', { name: 'Message' }).fill('today')
    await expect(estimate).toHaveText(before)
    await bench.getByRole('button', { name: 'Allow', exact: true }).click()
    await expect(body).toContainText('Sent today')
    await expect.poll(order).toEqual(expected)
    await expect(estimate.getByLabel('Reference')).toHaveValue('retain')
    await expect(bench.getByRole('button', { name: 'Try again' })).toHaveCount(0)
  })

  await test.step('An earlier paragraph preserves plugin state and a pending inquiry keeps its focus', async () => {
    const bench = stage.getByTestId('extension-bench')
    const draft = bench.getByLabel('Draft')
    await draft.fill('Still here')
    await bench.getByText('Insert paragraph').click()
    await expect(draft).toHaveValue('Still here')
    const field = bench.getByRole('textbox', { name: 'Which folder?' })
    await field.press('Enter')
    await field.press('Enter')
    await expect(field).toBeFocused()
    await expect(field).not.toBeEditable()
    await bench.getByText('Complete 1').click()
    await expect(field).toBeEditable()
  })

  await test.step('resizing across [720, 360, 240], light/dark, RTL and auditPage pass cleanly', async () => {
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('chatRetries:1')
        await expect(telemetry).toContainText('suggestion:f1')
        await expect(telemetry).toContainText('branch:first')
      },
    })
  })

  assertNoErrors()
})

// A separate clock and deliberate render failure keep this scenario isolated from the real-time motion tests.
test('An approval expires, renews and reconciles in place without repeating the action', async ({ page }) => {
  test.slow()
  await page.clock.install()
  const { stage, errors, assertNoErrors } = await openBench(page, 'chat')
  const area = stage.getByTestId('approval-bench')
  const log = area.getByRole('log', { name: 'Room' })
  const card = log.locator('[data-slot="permission-request"]')
  const status = area.locator('[data-slot="chat-status"]')
  const allow = card.getByRole('button', { name: 'Allow', exact: true })
  const renew = card.getByRole('button', { name: 'Renew' })
  const press = (name: string) => area.getByRole('button', { name, exact: true }).click()

  await test.step('One request outside the log, optional focus, warning and local expiry', async () => {
    await expect(log).not.toHaveAttribute('aria-busy', 'true')
    await expect(status).toHaveText('Your answer is needed: Release the room?')
    await press('1 request waiting')
    await expect(card).toBeFocused()
    await press('Reveal room')
    await expect(area.getByText('Reveal room')).toBeFocused()
    await press('Use sync')
    await allow.evaluate(button => { (button as HTMLElement).click(); (button as HTMLElement).click() })
    await expect(area).toContainText('Calls 1')
    await page.clock.fastForward(401)
    await press('Start deadline')
    await expect(allow).toHaveAccessibleDescription(/Release the room.*will be sold again.*Expires at/)
    await page.clock.fastForward(31_000)
    await expect(status).toContainText('expires soon')
    await allow.focus()
    await page.clock.fastForward(30_000)
    await expect(status).toContainText('Expired')
    await expect(card).toBeFocused()
    await expect(allow).toHaveCount(0)
    await renew.click()
    await expect(card).toContainText('Expires in 3 min')
    await page.clock.fastForward(401) // A synchronous renewal guards both answers for 400 ms.
  })

  await test.step('One promise, safe problems, cancelled external window and lost approval', async () => {
    await allow.evaluate(button => { (button as HTMLElement).click(); (button as HTMLElement).click() })
    await expect(area).toContainText('Calls 2')
    await expect(renew).toHaveCount(0)
    await expect(allow).toBeDisabled()
    await press('Reject safely')
    await expect(card).toContainText('Sign in again')
    await allow.click()
    await press('Cancel window')
    await expect(allow).toBeEnabled()
    await card.getByRole('button', { name: 'Deny' }).click()
    await expect(allow).toBeEnabled()
    await expect(card).toContainText('Try again')
    await allow.click()
    await page.clock.fastForward(181_000)
    await expect(renew).toHaveCount(0)
    await press('Lose response')
    await expect(card).toContainText('Needs checking')
    await expect(allow).toBeDisabled()
    await expect(renew).toHaveCount(0)
    await expect(area).toContainText('Calls 4')
    await press('Reconcile')
    await press('Verify')
    await expect(card).toContainText('Still offline')
    await press('Use sync')
    await press('Verify')
    await expect(card).toContainText('Partially done')
    await expect(card.getByText('One', { exact: true })).toBeVisible()
    await press('Show request')
    for (const fact of ['Arno', 'Room change', '€140', 'Tonight', 'will be sold again']) await expect(card).toContainText(fact)
    await expect(area).toContainText('Calls 4')
  })

  await test.step('A short activation starts on Cancel, a completed hold has no second gate', async () => {
    const hold = area.getByRole('button', { name: 'Cancel booking', exact: true })
    await hold.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await hold.focus()
    await page.keyboard.down('Enter')
    await page.keyboard.down('Enter') // auto-repeat during a hold must not open the dialog
    await page.clock.fastForward(2000)
    await page.keyboard.down('Enter')
    await page.clock.fastForward(2000)
    await page.keyboard.up('Enter')
    await expect(area).toContainText('Holds 1')
    await expect(dialog).toHaveCount(0)
    await page.clock.fastForward(500)
    await hold.click()
    await dialog.getByRole('button', { name: 'Cancel booking' }).click()
    await expect(area).toContainText('Holds 2')
  })

  await test.step('An app fault is isolated and new data restores the card', async () => {
    const field = area.locator('textarea')
    await field.fill('Keep this')
    await press('Toggle fault')
    await expect(area).toContainText('Report delivery')
    await expect(log).toContainText('Could not display this content')
    await expect(field).toHaveValue('Keep this')
    await press('Toggle fault')
    await expect(log).toContainText('Restored delivery')
    await expect(field).toHaveValue('Keep this')
    await press('Inspect receipts')
    const plugin = area.getByRole('textbox', { name: 'Plugin draft' })
    await plugin.fill('Still here')
    await press('Insert paragraph')
    await expect(plugin).toHaveValue('Still here')
    await press('Toggle plugin')
    await expect(area.getByTestId('receipt-list')).toContainText('Could not display this content')
    await press('Toggle plugin')
    await expect(plugin).toBeVisible()
    await expect(field).toHaveValue('Keep this')
    // React reports caught renders to the console in the production build.
    for (const reason of ['Expected extension failure', 'Expected plugin failure']) {
      const expected = errors.findIndex(error => error.startsWith('console.error:') && error.includes(reason))
      if (expected >= 0) errors.splice(expected, 1)
    }
    assertNoErrors()
  })

  await test.step('Each outcome has distinct words when colours are forced', async () => {
    await page.emulateMedia({ forcedColors: 'active' })
    const receipts = area.getByTestId('receipt-list')
    const states = ['In coda', 'In corso', 'Fatto', 'Fatto in parte', 'Non riuscito', 'Da controllare', 'Scaduta', 'Sostituita', 'Ritirata']
    await expect(receipts.locator('[data-slot="permission-request-decision"]')).toHaveText(states.map(s => s + ' · Arno'))
    await expect(receipts.getByRole('button', { name: 'Consenti' })).toHaveCount(0)
    assertNoErrors()
  })
})

test('With motion a dismissed ResponseStream fades and rises away, and onDismiss runs once its exit is over', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'chat', { motion: 'premium' })
  const telemetry = stage.getByTestId('chat-telemetry')
  const article = stage.getByTestId('response-stream-en').getByRole('article', { name: 'Atlas answer', exact: true })
  await page.waitForFunction(() => performance.getEntriesByType('resource').some((entry) => /motion-impl/.test(entry.name)))
  await waitFrames(page, 3)
  await article.getByRole('button', { name: /Stop/ }).click()
  await expect(article).toHaveAttribute('data-status', 'stopped')

  // Every frame from the click until the bench counts the dismissal: how the answer looked, and when it was told.
  const watching = page.evaluate(
    () =>
      new Promise<{ ms: number; stalled: number; faded: boolean; rose: boolean; seenBefore: boolean }>((done) => {
        const out = { ms: 0, stalled: 0, faded: false, rose: false, seenBefore: false }
        let start = 0
        let last = 0
        document.addEventListener('click', () => { start = last = performance.now() }, { capture: true, once: true })
        const frame = () => {
          // A loaded runner can go hundreds of milliseconds without painting a frame.
          const now = performance.now()
          if (start) out.stalled += Math.max(0, now - last - 100)
          last = now
          const answer = document.querySelector<HTMLElement>('[data-testid="response-stream-en"] [data-slot="response-stream"]')
          const told = /sDismiss:1/.test(document.querySelector('[data-testid="chat-telemetry"]')?.textContent ?? '')
          if (answer && start > 0 && !told) {
            const style = getComputedStyle(answer)
            out.seenBefore = true
            if (Number(style.opacity) < 0.9) out.faded = true
            if (new DOMMatrix(style.transform).m42 + parseFloat(style.translate.split(' ')[1] ?? '0') < -0.5) out.rose = true
          }
          if (told) done({ ...out, ms: now - start })
          else if (start === 0 || now - start < 2000) requestAnimationFrame(frame)
          else done({ ...out, ms: Infinity })
        }
        requestAnimationFrame(frame)
      }),
  )
  await article.getByRole('button', { name: 'Dismiss', exact: true }).click()
  const { ms, stalled, faded, rose, seenBefore } = await watching
  expect(seenBefore, 'the answer stays while it leaves').toBe(true)
  expect(faded && rose, 'it fades and rises before onDismiss').toBe(true)
  expect(ms, 'onDismiss waits for the exit (row-exit, 140ms)').toBeGreaterThanOrEqual(130)
  expect(ms).toBeLessThan(2000)
  expect(ms - stalled).toBeLessThan(600)
  await expect(telemetry).toContainText('sDismiss:1')
  assertNoErrors()
})

test('A stopped ResponseStream drawn again as Motion arrives keeps its words and its Stopped line still, and Dismiss then leaves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // The chunk is held until the answer is stopped and the focus has left it.
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route(/motion-impl/, async (route) => {
    await held
    await route.continue()
  })
  const opening = openBench(page, 'chat', { motion: 'premium' })
  const stage = page.locator('[data-bench-stage]')
  const article = stage.getByTestId('response-stream-en').getByRole('article', { name: 'Atlas answer', exact: true })
  await article.getByRole('button', { name: /Stop/ }).click()
  await expect(article).toHaveAttribute('data-status', 'stopped')
  await page.waitForTimeout(400)
  await article.evaluate((node) => (node.ownerDocument.activeElement as HTMLElement | null)?.blur())
  await article.evaluate((node) => { node.dataset.probe = 'first' })
  const watching = article.evaluate(
    (node) =>
      new Promise<{ redrawn: boolean; moving: string[] }>((done) => {
        const start = performance.now()
        const out = { redrawn: false, moving: [] as string[] }
        const frame = () => {
          const answer = node.ownerDocument.querySelector<HTMLElement>('[data-testid="response-stream-en"] [data-slot="response-stream"]')
          if (answer && answer.dataset.probe !== 'first') {
            out.redrawn = true
            for (const animation of answer.getAnimations({ subtree: true })) {
              const target = (animation.effect as KeyframeEffect | null)?.target as HTMLElement | null
              if (animation.playState === 'running' && target?.dataset.slot) out.moving.push(target.dataset.slot)
            }
          }
          if (performance.now() - start < 1500) requestAnimationFrame(frame)
          else done(out)
        }
        requestAnimationFrame(frame)
      }),
  )
  release()
  const { assertNoErrors } = await opening
  const { redrawn, moving } = await watching
  expect(redrawn, 'the answer is drawn again in Motion\'s element').toBe(true)
  expect([...new Set(moving)], 'nothing there rises or fades again').toEqual([])
  await expect(stage.getByTestId('chat-telemetry')).not.toContainText('sDismiss:1')
  await article.getByRole('button', { name: 'Dismiss', exact: true }).click()
  await expect(stage.getByTestId('chat-telemetry')).toContainText('sDismiss:1')
  assertNoErrors()
})

test.describe('Chat and AI conversation components on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    await installClipboardSpy(page)
    const { stage, assertNoErrors } = await openBench(page, 'chat')
    const telemetry = stage.getByTestId('chat-telemetry')

    const chatSection = stage.getByTestId('chat-section')
    const convSection = stage.getByTestId('conversation-section')
    const virtualSection = stage.getByTestId('virtual-conversation-section')
    const promptSection = stage.getByTestId('prompt-input-section')
    const templateSection = stage.getByTestId('prompt-template-section')
    const streamSection = stage.getByTestId('response-stream-section')
    const modelSection = stage.getByTestId('model-context-section')
    const branchSection = stage.getByTestId('response-branches-section')
    const tokenSection = stage.getByTestId('token-alternatives-section')
    const hilSection = stage.getByTestId('agent-chat-hil-section')

    // Tap suggestion chip in Chat, tap Send, then tap Stop.
    await chatSection.getByRole('button', { name: 'Draft a reminder', exact: true }).tap()
    await expect(chatSection.getByRole('textbox', { name: 'Message', exact: true })).toHaveValue('Draft a reminder')
    const chatAction = chatSection.locator('[data-slot="prompt-input-button"]')
    await chatAction.tap()
    await expect(telemetry).toContainText('chatBusy:true')
    await chatAction.tap()
    await expect(telemetry).toContainText('chatBusy:false')
    await expect(telemetry).toContainText('chatStops:1')

    // Tap `+ 1 more` on ResponseStream chips and Italian `Interrompi`.
    const enArticle = streamSection.getByTestId('response-stream-en').getByRole('article', { name: 'Atlas answer', exact: true })
    await enArticle.getByRole('button', { name: '+ 1 more', exact: true }).tap()
    await expect(enArticle.getByRole('list', { name: 'Sent while it writes', exact: true }).getByRole('listitem')).toHaveCount(4)

    const itArticle = streamSection.getByTestId('response-stream-it').getByRole('article', { name: 'Risposta di Atlas', exact: true })
    await itArticle.getByRole('button', { name: /Interrompi/ }).tap()
    await expect(telemetry).toContainText('itStops:1')

    // Tap Compact context in ContextMeter and verify focus returns to meter.
    await modelSection.getByRole('button', { name: 'Compact context', exact: true }).tap()
    await expect(modelSection.getByRole('meter', { name: 'Tokens', exact: true })).toBeFocused()
    await expect(telemetry).toContainText('compact:true')

    // Tap Next version in ResponseBranches.
    await branchSection.getByRole('button', { name: 'Next version', exact: true }).tap()
    await expect(branchSection.getByRole('status').filter({ hasText: 'Version' })).toContainText('3 / 3')

    // Tap Tone select in TokenAlternatives, pick inaugural, then Reset.
    await tokenSection.getByRole('combobox', { name: 'Tone', exact: true }).tap()
    await page.getByRole('option', { name: /inaugural/ }).tap()
    await expect(tokenSection.getByTestId('token-alternatives-output')).toContainText('inaugural')
    await tokenSection.getByRole('button', { name: 'Reset', exact: true }).tap()
    await expect(tokenSection.getByTestId('token-alternatives-output')).toContainText('first')

    // Tap Use prompt in PromptTemplate.
    await templateSection.getByRole('button', { name: 'Use prompt', exact: true }).tap()
    await expect(templateSection.getByTestId('prompt-template-output')).toContainText('Print estimate')

    const approval = stage.getByTestId('approval-bench')
    await approval.getByRole('button', { name: '1 request waiting' }).tap()
    await expect(approval.getByRole('article', { name: 'Release the room?' })).toBeFocused()
    await approval.getByRole('button', { name: 'Cancel booking' }).tap()
    const cancel = page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true })
    await expect(cancel).toBeFocused()
    await cancel.tap()
    await expect(approval).toContainText('Holds 0')

    // Tap suggestion chip and Skip on mobile HIL Inquiry, then Change back so active controls are audited too.
    const hilInquiry = hilSection.getByTestId('hil-chat-region').locator('[data-slot="inquiry"]')
    await hilInquiry.getByRole('button', { name: 'Exec team', exact: true }).tap()
    await expect(hilInquiry.getByRole('textbox', { name: 'Who is the primary audience?', exact: true })).toHaveValue('Exec team')
    await hilInquiry.getByRole('button', { name: 'Continue', exact: true }).tap()
    await expect(telemetry).toContainText('hilAns:1')

    // Move focus off controls before auditing touch targets and contrast.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    const verifyAllTouchTargets = async () => {
      await expectTouchTargets(chatSection, 44)
      await expectTouchTargets(convSection, 44)
      await expectTouchTargets(virtualSection, 44)
      await expectTouchTargets(promptSection, 44)
      await expectTouchTargets(templateSection, 44)
      await expectTouchTargets(streamSection, 44)
      await expectModelSectionTouchTargets(modelSection, 44)
      await expectTouchTargets(branchSection, 44)
      await expectTouchTargets(tokenSection, 44)
      await expectTouchTargets(hilSection.getByTestId('hil-chat-region'), 44)
    }

    await expectNoHorizontalOverflow(stage)
    await verifyAllTouchTargets()
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await verifyAllTouchTargets()
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await verifyAllTouchTargets()
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
