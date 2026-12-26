// Per-component Playwright E2E suite for what a `Chat` holds besides text: ordered `parts`, cards of the app, and the
// whole life of a request (sending, refused, lost, expired, renewed, answered elsewhere, read again), what is said of
// it and how a request out of sight is reached. The thread and the field are in `chat.spec.ts`.
import { expect, test, type Page } from 'playwright/test'
import { expectCleanAudit, expectNoHorizontalOverflow, expectTouchTargets, openBench, setBenchState, waitFrames } from '../helpers/component-contract'

const open = async (page: Page, scene: string, options: Parameters<typeof openBench>[2] = {}) => {
  const bench = await openBench(page, 'chat-parts', options)
  const { stage } = bench
  const press = (name: string) => stage.getByRole('button', { name, exact: true }).click()
  await press(`Scene ${scene}`)
  return {
    ...bench,
    press,
    log: stage.getByTestId('log'),
    pending: stage.getByTestId('pending'),
    chat: stage.locator('[data-slot="chat"]'),
    thread: stage.locator('[data-slot="conversation-thread"]'),
    said: stage.locator('[data-slot="chat-sr"]'),
    part: (id: string) => stage.locator(`[data-chat-part="${id}"]`),
    waiting: stage.locator('[data-slot="conversation-waiting"] button'),
  }
}

test('Parts keep their order and their state, before and after an answer', async ({ page }) => {
  const { stage, chat, thread, part, press, log, said, assertNoErrors } = await open(page, 'parts')
  const order = () => thread.locator('[data-slot="message"]').last().locator('[data-slot="message-body"] > *').evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset['chatPart'] ?? (el as HTMLElement).dataset['slot'] ?? el.tagName))

  await test.step('a user turn shows its card under the bubble, or alone with no empty bubble', async () => {
    const users = thread.locator('[data-slot="message"][data-from="user"]')
    await expect(users.first().locator('[data-slot="message-body"]')).toContainText('Compare these')
    await expect(users.first().locator('[data-slot="message-below"]').getByRole('group', { name: 'Quote' })).toBeVisible()
    await expect(users.nth(1).locator('[data-slot="message-body"]')).toHaveCount(0)
    await expect(users.nth(1)).toContainText('You:')
    await expect(users.nth(1)).toContainText('Only a card')
  })
  const before = await order()
  await test.step('answering changes the request where it stands, once', async () => {
    const note = part('q1').getByLabel('Note on the quote')
    await note.fill('Keep me')
    const allow = part('p1').getByRole('button', { name: 'Allow' })
    await allow.dblclick()
    await expect(log).toHaveText('allow:p1')
    await expect(part('p1')).toHaveAttribute('data-state', 'allowed')
    expect(await order()).toEqual(before)
    await expect(part('p1')).toBeFocused()
    await expect(said).toContainText('Pay the invoice: Done · Paid')
    // New data for the card before it leaves its state alone.
    await press('New data')
    await expect(part('q1')).toContainText('Quote 13')
    await expect(note).toHaveValue('Keep me')
  })
  await test.step('the receipt opens again with the rows that were asked', async () => {
    const receipt = part('p1').getByRole('button', { name: 'What was asked' })
    await expect(receipt).toHaveAttribute('aria-expanded', 'false')
    await receipt.click()
    await expect(part('p1')).toContainText('Northwind')
    await expect(part('p1')).toContainText('€ 400')
    await expect(part('p1')).toContainText('Ada')
    await part('p1').getByRole('button', { name: 'Check' }).click()
    await expect(log).toHaveText('allow:p1 | follow:p1:check')
  })
  await test.step('Copy takes words only, and an answer with something approved is not asked again', async () => {
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => { (window as unknown as { copied: string }).copied = text } } })
    })
    const last = thread.locator('[data-slot="message"]').last()
    await last.locator('[data-slot="message-actions"]').getByRole('button', { name: 'Copy' }).click()
    expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe('Here is the quote.\n\nQuote 13: € 500\n\nI can **pay** it today.')
    await expect(last.getByRole('button', { name: 'Try again' })).toHaveCount(0)
    await expect(last.getByRole('button', { name: 'Good answer' })).toBeVisible()
  })
  await test.step('while written only the last part is live', async () => {
    await press('Busy')
    await expect(thread).toHaveAttribute('aria-busy', 'true')
    await expect(part('q1')).toContainText('(writing)')
    await press('Busy')
  })
  await expectCleanAudit(page)
  assertNoErrors()
})

test('A card that breaks leaves the chat standing and can be drawn again', async ({ page }) => {
  const { chat, part, press, log, pending, thread, errors } = await open(page, 'broken')
  await expect(thread).toContainText('Before the card.')
  await expect(thread).toContainText('After the card.')
  await expect(part('q1')).toContainText('Quote could not be shown')
  await expect(part('x')).toContainText('This content cannot be shown here')
  await expect(chat).not.toContainText('raw-data')
  await expect(log).toContainText('error:q1:quote-broken')
  await expect(log).toContainText('error:x:No card named "constructor"')
  // It still waits for the person, broken or not.
  await expect(pending).toHaveText('card:Quote')
  await part('q1').getByRole('button', { name: 'Try again' }).click()
  await expect(part('q1')).toBeFocused()
  await expect(part('q1')).toContainText('Quote could not be shown')
  await press('New data')
  await expect(part('q1')).toContainText('Quote 13')
  expect(errors.filter((error) => !error.includes('quote-broken')), 'only the card threw').toEqual([])
})

test('A send that fails says so, and a yes that got lost is not sent twice', async ({ page }) => {
  const { part, press, log, said, thread, assertNoErrors } = await open(page, 'parts')
  const allow = part('p1').getByRole('button', { name: 'Allow' })
  await press('Sends refuse')
  await allow.click()
  await expect(allow).toBeFocused()
  await expect(part('p1')).toContainText('The bank is closed')
  await expect(said).toContainText('Pay the invoice: The bank is closed')
  await expect(allow).toBeFocused()
  await press('Sends lose')
  await part('p1').getByRole('button', { name: 'Deny' }).click()
  // A no can be sent again: it starts nothing.
  await expect(part('p1')).toContainText('That did not go through. Try again.')
  await allow.click()
  await expect(part('p1')).toHaveAttribute('data-status', 'unknown')
  await expect(part('p1')).toContainText('To check: no confirmation came back')
  await allow.click({ force: true })
  await allow.press('Enter')
  await part('p1').getByRole('button', { name: 'Deny' }).click({ force: true })
  await expect(log).toHaveText('allow:p1 | deny:p1 | allow:p1')
  // Still waiting: the thread is not busy even while the app's request runs.
  await press('Busy')
  await expect(thread).not.toHaveAttribute('aria-busy', 'true')
  await press('Settle elsewhere')
  await expect(part('p1')).toHaveAttribute('data-state', 'allowed')
  await expect(part('p1')).toContainText('To check')
  assertNoErrors()
})

test('A request that expires warns once, closes, and is renewed', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-04T09:00:00') })
  const { part, log, said, pending, assertNoErrors } = await open(page, 'expiring')
  const line = part('p1').locator('[data-slot="permission-request-expiry"]')
  await expect(line).toContainText('Expires in 5 min')
  await page.clock.runFor(2 * 60_000)
  await expect(line).toContainText('Expires in 3 min')
  await expect(said).toBeEmpty()
  await page.clock.runFor(61_000)
  await expect(said).toContainText('Pay the invoice: Expires in 2 min')
  await part('p1').getByRole('button', { name: 'Renew' }).click()
  await page.clock.runFor(1000)
  await expect(line).toContainText('Expires in 10 min')
  await page.clock.runFor(10 * 60_000)
  await expect(part('p1')).toHaveAttribute('data-status', 'expired')
  await expect(part('p1').getByRole('button', { name: 'Allow' })).toHaveAttribute('aria-disabled', 'true')
  await part('p1').getByRole('button', { name: 'Allow' }).click({ force: true })
  await expect(log).toHaveText('renew:p1')
  await part('p1').getByRole('button', { name: 'Renew' }).click()
  await page.clock.runFor(1000)
  await expect(part('p1')).not.toHaveAttribute('data-status', 'expired')
  await expect(pending).toHaveText('permission:Pay the invoice')
  await part('p1').getByRole('button', { name: 'Allow' }).click()
  await page.clock.runFor(1000)
  await expect(part('p1')).toHaveAttribute('data-state', 'allowed')
  assertNoErrors()
})

test('An answer to hold takes a hold, or a click and a question', async ({ page }) => {
  const { part, log, assertNoErrors } = await open(page, 'hold')
  const allow = part('p1').getByRole('button', { name: 'Allow' })
  await allow.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('It cannot be undone')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(log).toHaveText('nothing yet')
  await expect(allow).toBeFocused()
  // A short press of a key is the same question.
  await allow.press('Space')
  await dialog.getByRole('button', { name: 'Allow' }).click()
  await expect(log).toHaveText('allow:p1')
  await expect(part('p1')).toHaveAttribute('data-state', 'allowed')
  await expect(part('p1')).toBeFocused()
  assertNoErrors()
})
test('A whole hold answers without the question', async ({ page }) => {
  const { part, log } = await open(page, 'hold')
  await part('p1').getByRole('button', { name: 'Allow' }).hover()
  await page.mouse.down()
  await expect(log).toHaveText('allow:p1')
  await page.mouse.up()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Requests out of sight are said once and reached with one press each', async ({ page }) => {
  const { chat, part, thread, said, waiting, press, pending, log, assertNoErrors } = await open(page, 'long')
  await test.step('at the end three wait above, and the linked step counts once', async () => {
    await expect(pending).toHaveText('permission:First request | inquiry:Second request? | trail:Third request')
    await expect(waiting).toHaveText('3 requests are waiting')
    const last = thread.locator('[data-slot="message"]').last()
    const pill = (await waiting.boundingBox())!
    const end = (await last.boundingBox())!
    expect(end.y + end.height, 'the button covers no words at the end').toBeLessThanOrEqual(pill.y)
  })
  await test.step('each press goes to the next, from the oldest, and focuses it', async () => {
    const latest = chat.locator('[data-slot="conversation-latest"]')
    await waiting.click()
    await expect(part('p1')).toBeFocused()
    await expect(part('p1')).toBeInViewport({ ratio: 1 })
    await expect(waiting).toHaveText('2 requests are waiting')
    const place = await latest.boundingBox()
    await waiting.click()
    await expect(part('i1')).toBeFocused()
    await expect(waiting).toHaveText('2 requests are waiting')
    await waiting.click()
    await expect(part('s2')).toBeInViewport({ ratio: 1 })
    await expect(part('s2').getByRole('button', { name: 'Needs you' })).toBeFocused()
    await waiting.click()
    await expect(part('p1')).toBeFocused()
    expect(await latest.boundingBox(), 'the button back keeps its place').toEqual(place)
  })
  await test.step('the linked step leads to its request, and `reveal` says what it found', async () => {
    await part('s3').getByRole('button', { name: 'Needs you' }).click()
    await expect(part('p1')).toBeFocused()
    await chat.locator('[data-slot="conversation-latest"] button').click()
    await press('Reveal first')
    await expect(part('p1')).toBeFocused()
    await expect(log).toHaveText('reveal:true,false')
  })
  await test.step('a new one is one sentence, and the reader who is elsewhere is not moved', async () => {
    const top = await thread.evaluate((el) => el.scrollTop)
    await press('Add request')
    await expect(said).toHaveText('Your answer is needed: New request')
    await press('Add two requests')
    await expect(said).toHaveText('2 requests need your answer')
    expect(await thread.evaluate((el) => el.scrollTop)).toBe(top)
  })
  await expectCleanAudit(page)
  assertNoErrors()
})

test('A request taller than the thread stops at its top, a card that loads late too', async ({ page }) => {
  const { thread, press, assertNoErrors } = await open(page, 'long')
  const fromTop = (selector: string) => thread.evaluate((el, target) => {
    const card = [...el.querySelectorAll(target)].at(-1)!
    return Math.round(card.getBoundingClientRect().top - el.getBoundingClientRect().top)
  }, selector)
  await press('Add tall request')
  await expect.poll(() => fromTop('[data-awaiting]')).toBe(16)
  await thread.page().locator('[data-slot="conversation-latest"] button').click()
  await press('Add late card')
  await expect(thread).toContainText('Line 30')
  await expect.poll(() => fromTop('[data-chat-part="late"]')).toBe(16)
  assertNoErrors()
})

test('A thread that was hidden when a request came is at its end once shown', async ({ page }) => {
  const { stage, thread, press, part } = await open(page, 'expiring')
  const frame = stage.getByTestId('chat-frame')
  const display = (value: string) => frame.evaluate((el, next) => { el.style.display = next }, value)
  await display('none')
  await press('Scene long')
  await press('Add request')
  await display('')
  const gap = () => thread.evaluate((el) => Math.round(el.scrollHeight - el.scrollTop - el.clientHeight))
  await expect.poll(gap).toBeLessThanOrEqual(1)
  await expect(part('np49')).toBeInViewport({ ratio: 1 })
})

test('A Markdown plugin that throws, a gate pressed twice and a question being sent', async ({ page }) => {
  const { chat, thread, press, log, errors } = await open(page, 'defects')
  await test.step('the block shows its source and the rest of the chat stays', async () => {
    await expect(thread).toContainText('bad one')
    await expect(thread).toContainText('End.')
    expect(errors.filter((error) => !error.includes('plugin-broken')), 'only the plugin threw').toEqual([])
  })
  await test.step('a block keeps its state when another comes before it', async () => {
    await thread.getByRole('button', { name: 'Pressed 0' }).click()
    await press('Block before')
    await expect(thread).toContainText('const a = 1')
    await expect(thread.getByRole('button', { name: 'Pressed 1' })).toBeVisible()
  })
  await test.step('a gate is approved once', async () => {
    await thread.getByRole('button', { name: 'Needs you' }).click()
    await thread.getByRole('button', { name: 'Approve' }).evaluate((button: HTMLElement) => {
      button.click()
      button.click()
    })
    await expect(log).toHaveText('approve:gate')
  })
  await test.step('a question keeps the focus while it is sent, once, and a skipped one says it was skipped', async () => {
    const field = chat.getByRole('group', { name: 'Which colour?' }).or(chat.locator('[data-slot="inquiry"]')).first().getByRole('textbox')
    await field.fill('Blue')
    const go = chat.locator('[data-slot="inquiry"]').getByRole('button', { name: 'Continue' })
    await go.click()
    await expect(go).toBeFocused()
    await go.press('Enter')
    await expect(log).toHaveText('approve:gate | answer:color:Blue')
    await expect(go).toBeFocused()
    await page.waitForTimeout(500)
    await expect(go).toBeFocused()
    await chat.locator('[data-slot="inquiry"]').getByRole('button', { name: 'Skip' }).click()
    await expect(chat.locator('[data-slot="inquiry"]')).toContainText('Skipped')
  })
})

test('Nine outcomes are told by their words, also in forced colours and in a narrow, dark, right to left page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { stage, chat, part, assertNoErrors } = await open(page, 'outcomes')
  await page.emulateMedia({ forcedColors: 'active' })
  const words = { queued: 'Queued', running: 'In progress', done: 'Done', partial: 'Partly done', failed: 'Not done', unknown: 'To check', expired: 'Expired', replaced: 'Replaced', withdrawn: 'Withdrawn' }
  for (const [status, word] of Object.entries(words)) await expect(part(`p-${status}`)).toContainText(`${word} · Payment ${status}`)
  expect(new Set(Object.values(words)).size).toBe(9)
  await page.emulateMedia({ forcedColors: 'none' })
  for (const scene of ['outcomes', 'parts', 'long', 'hold']) {
    await stage.getByRole('button', { name: `Scene ${scene}`, exact: true }).click()
    for (const state of [{ scheme: 'light', dir: 'ltr' }, { scheme: 'dark', dir: 'rtl' }] as const) {
      await setBenchState(page, state)
      await waitFrames(page, 2)
      await expectNoHorizontalOverflow(chat)
      await expectCleanAudit(page)
    }
  }
  assertNoErrors()
})

test.describe('on touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('the button to the requests and their answers are 44px', async ({ page }) => {
    const { chat, waiting, part } = await open(page, 'long')
    await expect(waiting).toBeVisible()
    await expectTouchTargets(chat)
    await waiting.tap()
    await expect(part('p1')).toBeFocused()
    await expectTouchTargets(chat)
  })
})
