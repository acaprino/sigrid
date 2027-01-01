// `Dictation` as a session that makes things, on the page and on the card (the plain card is in `attachments-voice`): what is said is shown at once, what it becomes joins the list once, a correction
// stays where it is, and nothing under a finger moves while things arrive.
import { expect, test, type Page } from 'playwright/test'
import { expectCleanAudit, expectResponsiveSweep, expectTouchTargets, getInteractionEvents, openBench, setBenchState, setStageWidth, waitFrames } from '../helpers/component-contract'

const press = (page: Page, step: string) => page.getByTestId(step).click()

test('Dictation shows what is heard, lists what is understood, corrects it in place and ends with a summary', async ({ page }) => {
  test.slow()
  const { stage, assertNoErrors } = await openBench(page, 'dictation')
  const section = stage.getByTestId('dictation-session')
  const heard = section.locator('[data-slot="dictation-text"]')
  const list = section.getByRole('list', { name: 'Caught', exact: true })
  const rows = list.locator('[data-live-item]')
  const said = section.locator('[data-slot="dictation-content"] > output')
  const pause = section.getByRole('button', { name: 'Pause', exact: true })

  await test.step('the words come first, with what was recognized in them, and the newest line keeps its height', async () => {
    await expect(heard).toHaveText('Dimmi…')
    await expect(heard).not.toHaveAttribute('tabindex', '0')
    // The line in place of the empty list starts at the edge of its column, as the words do in theirs.
    const indent = await section.getByTestId('nothing-yet').evaluate((line) => Math.round(line.getBoundingClientRect().left - line.closest('[data-slot="dictation-items"]')!.getBoundingClientRect().left))
    expect(indent).toBe(0)
    await press(page, 'say-first')
    await expect(heard).toHaveText('Allora, domani alle nove devo chiamare il dentista')
    await expect(heard.locator('[data-slot="dictation-recognized"]')).toHaveText('domani alle nove')
    const foot = () => heard.locator('[data-slot="dictation-word"]').last().evaluate((word) => Math.round(word.getBoundingClientRect().bottom))
    const before = await foot()
    await press(page, 'say-second')
    expect(Math.abs((await foot()) - before)).toBeLessThanOrEqual(1)
    // What was recognized before goes back to being words; the newest piece is tinted.
    await expect(heard.locator('[data-slot="dictation-recognized"][data-past]')).toHaveText('domani alle nove')
    await expect(heard.locator('[data-slot="dictation-recognized"]:not([data-past])')).toHaveText('è urgente')
    await heard.focus()
    await expect(heard).toBeFocused()
  })

  await test.step('things join the list newest first and are said once; the commands do not move', async () => {
    const place = await pause.boundingBox()
    await press(page, 'land-first')
    await expect(rows).toHaveCount(1)
    await expect(said).toHaveText('Added: Chiamare il dentista')
    await press(page, 'land-second')
    await expect(rows).toHaveCount(2)
    await expect(rows.first()).toContainText('Comprare la vernice per la ringhiera')
    await expect(rows.first()).toContainText('P1')
    await expect(said).toHaveText('Added: Comprare la vernice per la ringhiera')
    expect(await pause.boundingBox()).toEqual(place)
    expect((await getInteractionEvents(page)).filter(({ kind, source }) => kind === 'commit' && source === 'program')).toHaveLength(2)
    await expect(page.locator('[data-slot="dictation-flight"]')).toHaveCount(0)
  })

  await test.step('a correction changes the thing where it is', async () => {
    await press(page, 'say-third')
    await press(page, 'correct')
    await expect(rows).toHaveCount(2)
    await expect(rows.nth(1)).toContainText('Giovedì 09:00')
    await expect(rows.nth(1)).toContainText('Updated')
    await expect(said).toHaveText('Updated: Chiamare il dentista')
    await press(page, 'settle')
    await expect(rows.nth(1)).not.toContainText('Updated')
  })

  await test.step('one button pauses and resumes in the same place', async () => {
    const place = await pause.boundingBox()
    await pause.click()
    const resume = section.getByRole('button', { name: 'Resume', exact: true })
    await expect(resume).toBeFocused()
    expect(await resume.boundingBox()).toEqual(place)
    await expect(section.locator('[data-slot="dictation-caption"]')).toContainText('Paused. Tap to resume')
    // The caption is a status; the time beside it is not said each second.
    await expect(section.locator('[data-slot="dictation-caption"] [role="status"]')).toHaveText('Paused. Tap to resume')
    await expect(section.locator('[data-slot="dictation-caption"]')).toContainText('0:12')
    // While the microphone opens again the button keeps its name, and a thing can still be taken away.
    await press(page, 'wait')
    await expect(resume).toHaveAttribute('aria-busy', 'true')
    await expect(section.locator('[data-slot="dictation-caption"]')).toContainText('Starting…')
    await expect(rows.first().getByRole('button')).toBeEnabled()
    await press(page, 'wait')
    await resume.click()
    await expect(pause).toBeVisible()
  })

  await test.step('it holds at every width, in both schemes and directions', async () => {
    await expectResponsiveSweep(page, stage)
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await expectTouchTargets(section.locator('[data-slot="dictation-foot"]'), 36)
  })

  await test.step('beside the list the words are quieter than above it, and start level with it', async () => {
    const size = () => heard.locator('div').first().evaluate((text) => parseFloat(getComputedStyle(text).fontSize))
    await setStageWidth(page, 480)
    const above = await size()
    await setStageWidth(page, 1200)
    expect(await size()).toBeLessThan(above)
    const [words, things] = [await heard.boundingBox(), await list.boundingBox()]
    expect(words!.x + words!.width).toBeLessThan(things!.x)
    expect(words!.y + words!.height).toBeLessThan(things!.y + 300)
    await setStageWidth(page, 480)
    await press(page, 'large')
    expect(await size()).toBe(30)
    await expectCleanAudit(page)
    await setStageWidth(page, null)
  })

  await test.step('one thing is taken away, and the end leaves the rest where it was', async () => {
    await rows.first().getByRole('button', { name: 'Remove: Comprare la vernice per la ringhiera', exact: true }).click()
    await expect(rows).toHaveCount(1)
    const place = await rows.first().boundingBox()
    await press(page, 'done')
    await expect(heard).toHaveText('2 cose fuori dalla testa')
    expect(await rows.first().boundingBox()).toEqual(place)
    await expectCleanAudit(page)
  })

  await test.step('at rest the app shows its own page, and the button waits where it was', async () => {
    const button = section.locator('[data-dictation-command]')
    const place = await button.boundingBox()
    await press(page, 'rest')
    await expect(section.getByTestId('at-rest')).toBeVisible()
    await expect(heard).toHaveCount(0)
    await expect(section.getByRole('group', { name: 'Dictation', exact: true }).getByRole('button', { name: 'Dictate', exact: true })).toBeVisible()
    expect(await button.boundingBox()).toEqual(place)
    await button.click()
    await expect(section.getByTestId('at-rest')).toHaveCount(0)
    await expect(section.locator('[data-slot="dictation"]')).toHaveAttribute('data-listening', '')
    await expect(pause).toBeFocused()
  })
  assertNoErrors()
})

test('Dictation keeps the words as text: their order, their wrapping, one announcement', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'dictation')
  const card = stage.getByTestId('plain-row').getByRole('group', { name: 'Plain', exact: true })
  const words = card.locator('[data-slot="dictation-word"]')
  const said = card.locator('[data-slot="dictation-content"] > output')
  const lefts = () => words.evaluateAll((all) => all.map((word) => Math.round(word.getBoundingClientRect().left)))

  await test.step('in a row it keeps its width, and a summary that is false hides nothing', async () => {
    expect((await card.boundingBox())!.width).toBeGreaterThan(300)
    await expect(card).toContainText('Speak')
    await press(page, 'plain-settled')
    await expect(words).toHaveCount(8)
    await expect(said).toHaveText('one two tomorrow at nine call the dentist')
  })

  await test.step('a mark that comes later is drawn, not said; only what is new is said', async () => {
    const announced = await page.evaluate(async () => {
      const output = document.querySelector('[data-testid="plain-row"] output')!
      let changes = 0
      const watch = new MutationObserver((records) => { changes += records.length })
      watch.observe(output, { childList: true, characterData: true, subtree: true })
      document.querySelector<HTMLElement>('[data-testid="plain-marked"]')!.click()
      await new Promise((done) => setTimeout(done, 100))
      watch.disconnect()
      return changes
    })
    await expect(card.locator('[data-slot="dictation-recognized"]')).toHaveText('tomorrow at nine')
    expect(announced).toBe(0)
    await expect(card.locator('[data-slot="dictation-text"] [aria-live]')).toHaveCount(0)
    await press(page, 'plain-more')
    await expect(said).toHaveText('then go')
  })

  await test.step('words follow their own script, whatever the direction of the page', async () => {
    const rtl = (at: readonly number[]) => at.every((left, index) => index === 0 || left < at[index - 1]!)
    await press(page, 'plain-hebrew')
    await expect(words).toHaveCount(3)
    expect(rtl(await lefts())).toBe(true)
    await setBenchState(page, { dir: 'rtl' })
    await press(page, 'plain-settled')
    await expect(words).toHaveCount(8)
    expect(rtl([...(await lefts()).slice(0, 3)].reverse())).toBe(true)
    await setBenchState(page, { dir: 'ltr' })
  })

  await test.step('a long address wraps, and a long talk has few elements', async () => {
    await setStageWidth(page, 390)
    await press(page, 'plain-address')
    const over = () => card.locator('[data-slot="dictation-text"]').evaluate((box) => box.scrollWidth - box.clientWidth)
    await expect(words).toHaveCount(3)
    expect(await over()).toBe(0)
    await press(page, 'plain-long')
    await expect(words).toHaveCount(80)
    await expect(words.last()).toHaveText('w2999')
    await setStageWidth(page, null)
  })

  await test.step('the silk takes the colour it is given', async () => {
    await setBenchState(page, { scheme: 'light' })
    const [red, , blue] = await card.locator('[data-slot="silk-stage-ground"] stop').first().evaluate((stop) => {
      const canvas = document.createElement('canvas').getContext('2d')!
      canvas.fillStyle = getComputedStyle(stop).stopColor
      canvas.fillRect(0, 0, 1, 1)
      return Array.from(canvas.getImageData(0, 0, 1, 1).data)
    })
    expect(red! - blue!).toBeGreaterThan(8)
  })
  assertNoErrors()
})

test('Dictation makes things on the card too, and keeps the list below the words when asked', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'dictation')
  const section = stage.getByTestId('dictation-session')
  const heard = section.locator('[data-slot="dictation-text"]')
  const list = section.getByRole('list', { name: 'Caught', exact: true })
  const below = async () => {
    const [words, things] = [await heard.boundingBox(), await list.boundingBox()]
    return words!.y + words!.height <= things!.y
  }

  await test.step('list="below" holds on a wide page', async () => {
    await setStageWidth(page, 1200)
    await press(page, 'say-first')
    await press(page, 'land-first')
    expect(await below()).toBe(false)
    await press(page, 'below')
    expect(await below()).toBe(true)
    await setStageWidth(page, null)
  })

  await test.step('the card holds the words, the list and one button that keeps its size', async () => {
    await press(page, 'card')
    const card = section.getByRole('group', { name: 'Dictation', exact: true })
    await expect(card).toHaveAttribute('data-layout', 'card')
    await expect(card).toContainText('Listening')
    await press(page, 'say-second')
    await press(page, 'land-second')
    await expect(list.locator('[data-live-item]')).toHaveCount(2)
    expect(await below()).toBe(true)
    const pause = card.getByRole('button', { name: 'Pause', exact: true })
    const size = await pause.boundingBox()
    await pause.click()
    await expect(card).toContainText('Paused')
    const resume = await card.getByRole('button', { name: 'Resume', exact: true }).boundingBox()
    expect([resume!.width, resume!.height]).toEqual([size!.width, size!.height])
    await expectResponsiveSweep(page, stage)
    await expectCleanAudit(page)
  })
  assertNoErrors()
})

test('Dictation carries the words heard to the title, and every movement gives way at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'dictation', { motion: 'premium' })
  const flights = page.locator('[data-slot="dictation-flight"]')
  const titles = stage.locator('[data-slot="item-row-title"]')
  const rest = () => page.evaluate(() => document.querySelectorAll('[data-slot="dictation-flight"]').length === 0 && Array.from(document.querySelectorAll('[data-slot="item-row-title"]')).every((title) => getComputedStyle(title).opacity === '1'))

  await test.step('each word of the title travels from the same word of the text and lands on it', async () => {
    await press(page, 'say-first')
    // Held still in the middle of the way: the copies are there, the title waits for them.
    const way = await page.evaluate(async () => {
      document.querySelector<HTMLElement>('[data-testid="land-first"]')!.click()
      await new Promise(requestAnimationFrame)
      const copies = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="dictation-flight"]'))
      const texts = copies.map((copy) => copy.textContent)
      const ends = copies.map((copy) => {
        const [flight] = copy.getAnimations()
        flight!.pause()
        flight!.currentTime = Number(flight!.effect!.getComputedTiming().endTime)
        const { left, top } = copy.getBoundingClientRect()
        return { left, top }
      })
      const title = document.querySelector<HTMLElement>('[data-slot="item-row-title"]')!
      const range = document.createRange()
      range.setStart(title.firstChild!, 0)
      range.setEnd(title.firstChild!, 'Chiamare'.length)
      const { left } = range.getBoundingClientRect()
      return { texts, hidden: getComputedStyle(title).opacity, first: ends[0], left }
    })
    expect(way.texts).toEqual(['Chiamare', 'il', 'dentista'])
    expect(way.hidden).toBe('0')
    expect(Math.abs(way.first!.left - way.left)).toBeLessThanOrEqual(2)
    await expect.poll(rest).toBe(true)
  })

  await test.step('the silk of the screen rises with the voice and comes down with it', async () => {
    const top = () => stage.locator('[data-slot="silk-stage-foot"]').evaluate((fold) => Math.round(fold.getBoundingClientRect().top))
    // It fades in under what is above the page (a title bar): no hard edge there.
    await expect(stage.getByTestId('dictation-session').locator('[data-slot="silk-stage-ground"]')).toHaveCSS('mask-image', /linear-gradient/)
    await press(page, 'quiet')
    await expect.poll(async () => { const a = await top(); await waitFrames(page, 3); return a === (await top()) }).toBe(true)
    const low = await top()
    await press(page, 'loud')
    await expect.poll(top).toBeLessThan(low - 40)
    await setBenchState(page, { motion: 'off' })
    await expect.poll(top).toBe(low)
    await setBenchState(page, { motion: 'premium' })
  })

  await test.step('a thing that arrives while another is on its way leaves nothing behind', async () => {
    await press(page, 'say-second')
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('[data-testid="land-second"]')!.click()
      document.querySelector<HTMLElement>('[data-testid="correct"]')!.click()
    })
    await expect(titles).toHaveCount(2)
    await expect.poll(rest).toBe(true)
    await expect(flights).toHaveCount(0)
  })

  await test.step('the tint of what was recognized comes with its words, not before them', async () => {
    await page.reload()
    await expect(page.locator('[data-bench-ready="dictation"]')).toBeVisible()
    await waitFrames(page, 4)
    const grounds = await page.evaluate(async () => {
      document.querySelector<HTMLElement>('[data-testid="say-first"]')!.click()
      await new Promise(requestAnimationFrame)
      const tint = document.querySelector<HTMLElement>('[data-slot="dictation-recognized"]')!
      const ground = () => getComputedStyle(tint).backgroundColor
      const [fade] = tint.getAnimations().filter((one) => !(one instanceof CSSTransition))
      fade!.pause()
      fade!.currentTime = 0
      const before = ground()
      fade!.finish()
      return { before, after: ground() }
    })
    expect(grounds.before).toBe('rgba(0, 0, 0, 0)')
    expect(grounds.after).not.toBe(grounds.before)
  })

  await test.step('a copy is gone with its animation, not a frame later at the corner of the page', async () => {
    await setBenchState(page, { motion: 'premium' })
    await page.reload()
    await expect(page.locator('[data-bench-ready="dictation"]')).toBeVisible()
    await waitFrames(page, 4)
    await press(page, 'say-first')
    const left = await page.evaluate(async () => {
      document.querySelector<HTMLElement>('[data-testid="land-first"]')!.click()
      await new Promise(requestAnimationFrame)
      const copies = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="dictation-flight"]'))
      const during = copies.map((copy) => getComputedStyle(copy).visibility)
      copies.forEach((copy) => copy.getAnimations().forEach((flight) => flight.cancel()))
      return { during, after: copies.map((copy) => getComputedStyle(copy).visibility) }
    })
    expect(left.during).toEqual(['visible', 'visible', 'visible'])
    expect(left.after).toEqual(['hidden', 'hidden', 'hidden'])
    await expect.poll(rest).toBe(true)
  })

  await test.step('turned off half way, everything is in its place', async () => {
    await page.reload()
    await expect(page.locator('[data-bench-ready="dictation"]')).toBeVisible()
    await waitFrames(page, 4)
    await press(page, 'say-first')
    await press(page, 'land-first')
    await setBenchState(page, { motion: 'off' })
    await expect.poll(rest).toBe(true)
    await expect(titles.first()).toHaveText('Chiamare il dentista')
  })
  assertNoErrors()
})
