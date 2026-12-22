// Per-component Playwright E2E suite for `Board` and `BoardCard`: lane geometry, concentric radii,
// hover-revealed card controls, keyboard reorder with focus restoration, quick-add footer, empty column state,
// RTL, light/dark schemes, touch mobile navigation, and a card carried with the mouse (its copy under the pointer on
// every frame, the lane and the place shown, Escape, a place outside the board, the scroll near an edge, and the card
// let go: in its place at once while the others slide to theirs, also while an app that saves elsewhere has not answered).
import { expect, test, type Locator, type Page } from 'playwright/test'
import { BOARD_ITEM_TYPE } from '../../../src/assemblies/board'
import {
  expectCleanAudit,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

/** Verifies neither the page nor the stage overflows horizontally (lanes scroll inside `[data-scroll-x]`). */
async function expectContainedBoard(stage: Locator): Promise<void> {
  const metrics = await stage.evaluate((node) => ({
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    stageOverflow: node.scrollWidth - node.clientWidth,
  }))
  expect(metrics.docOverflow).toBeLessThanOrEqual(1)
  expect(metrics.stageOverflow).toBeLessThanOrEqual(1)
}

type Box = { x: number; y: number; width: number; height: number }

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/** Presses a card and moves far enough for the board to take it. Returns where the card was and where it is held. */
async function takeCard(page: Page, card: Locator): Promise<{ from: Box; grab: { x: number; y: number } }> {
  const from = await boxOf(card)
  const grab = { x: from.x + 40, y: from.y + 12 }
  await page.mouse.move(grab.x, grab.y)
  await page.mouse.down()
  await page.mouse.move(grab.x + 6, grab.y + 2)
  await page.mouse.move(grab.x + 8, grab.y + 4)
  return { from, grab }
}

test('A card taken with the mouse stays under the pointer on every frame, shows its lane and its place, and is put where it is let go without being opened', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'board')
  const board = stage.locator('[data-slot="board"]')
  const telemetry = stage.getByTestId('board-telemetry')
  const card = (key: string) => board.locator(`[data-slot="board-item"][data-item-key="${key}"]`)
  const lane = (id: string) => board.locator(`[data-slot="board-column"][data-column-id="${id}"]`)
  const copy = page.locator('[data-slot="board-drag-preview"]')
  await expect(copy).toHaveCount(0)

  const { from, grab } = await takeCard(page, card('t-1'))
  await expect(copy).toHaveCount(1)
  await expect(card('t-1')).toHaveAttribute('data-held', '')
  await expect(board).toHaveAttribute('data-dragging', '')

  // On every frame from here: where the pointer last was, and where the copy is.
  await page.evaluate(() => {
    const held = window as unknown as { __boardTrace: { px: number; py: number; x: number; y: number }[]; __boardTraceOn: boolean }
    held.__boardTrace = []
    held.__boardTraceOn = true
    let at: { x: number; y: number } | null = null
    window.addEventListener('pointermove', (e) => { at = { x: e.clientX, y: e.clientY } }, true)
    const frame = () => {
      const node = document.querySelector<HTMLElement>('[data-slot="board-drag-preview"]')
      if (node && at) {
        const [x = 0, y = 0] = getComputedStyle(node).translate.split(' ').map((part) => Number.parseFloat(part))
        held.__boardTrace.push({ px: at.x, py: at.y, x, y })
      }
      if (held.__boardTraceOn) requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  })

  // Over the empty lane: it lights, and nothing else does.
  const done = await boxOf(lane('done'))
  await page.mouse.move(done.x + done.width / 2, done.y + 90, { steps: 14 })
  await expect(lane('done')).toHaveAttribute('data-item-target', 'true')
  await expect(lane('todo')).not.toHaveAttribute('data-item-target', /.*/)
  // Several pointer moves may land in one frame. Sample both lanes while the card is held.
  await waitFrames(page, 3)

  // Over the upper half of a card: the line is above it. Under the last card: the line is below it.
  const other = await boxOf(card('t-4'))
  await page.mouse.move(other.x + other.width / 2, other.y + other.height / 4, { steps: 10 })
  await expect(lane('progress')).toHaveAttribute('data-item-target', 'true')
  await expect(lane('done')).not.toHaveAttribute('data-item-target', /.*/)
  await expect(card('t-4')).toHaveAttribute('data-insert', 'before')
  await page.mouse.move(other.x + other.width / 2, other.y + other.height - 4, { steps: 4 })
  await expect(card('t-4')).toHaveAttribute('data-insert', 'after')
  await page.mouse.move(other.x + other.width / 2, other.y + other.height / 4, { steps: 4 })
  await expect(card('t-4')).toHaveAttribute('data-insert', 'before')
  await waitFrames(page, 3)

  const trace = await page.evaluate(() => {
    const held = window as unknown as { __boardTrace: { px: number; py: number; x: number; y: number }[]; __boardTraceOn: boolean }
    held.__boardTraceOn = false
    return held.__boardTrace
  })
  expect(trace.length, 'frames were seen while the card was carried').toBeGreaterThan(5)
  const off = trace.map((frame) => Math.max(Math.abs(frame.x - (from.x + frame.px - grab.x)), Math.abs(frame.y - (from.y + frame.py - grab.y))))
  expect(Math.max(...off), 'on every frame the copy is where the pointer holds it').toBeLessThan(0.75)

  // Let go: the card is there at once, the copy is gone, and the press that carried it opened nothing.
  await page.mouse.up()
  await expect(telemetry).toContainText('order:todo(t-2,t-3)|progress(t-1,t-4)|done()')
  await expect(copy).toHaveCount(0)
  await expect(card('t-1')).not.toHaveAttribute('data-held', /.*/)
  await expect(board).not.toHaveAttribute('data-dragging', /.*/)
  await expect(board.locator('[data-insert]')).toHaveCount(0)
  await expect(board.locator('[data-item-target]')).toHaveCount(0)
  await waitFrames(page, 3)
  await expect(telemetry).toContainText('opened:none')

  // A press that does not move is still a press: the card opens.
  await card('t-2').getByRole('button', { name: 'Audit keyboard shortcuts', exact: true }).click()
  await expect(telemetry).toContainText('opened:t-2')
  assertNoErrors()
})

test('Escape and a card let go outside every lane put the card back, and a place outside the board hears the card and takes it', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'board')
  const board = stage.locator('[data-slot="board"]')
  const telemetry = stage.getByTestId('board-telemetry')
  const card = (key: string) => board.locator(`[data-slot="board-item"][data-item-key="${key}"]`)
  const lane = (id: string) => board.locator(`[data-slot="board-column"][data-column-id="${id}"]`)
  const copy = page.locator('[data-slot="board-drag-preview"]')
  const start = 'order:todo(t-1,t-2,t-3)|progress(t-4)|done()'
  const place = stage.getByRole('heading', { level: 1 })
  const outside = await boxOf(place)
  await expect(telemetry).toContainText(start)

  await test.step('Escape puts the card back, and letting go of the button afterwards presses nothing', async () => {
    const { grab } = await takeCard(page, card('t-1'))
    const done = await boxOf(lane('done'))
    await page.mouse.move(done.x + done.width / 2, done.y + 90, { steps: 6 })
    await expect(lane('done')).toHaveAttribute('data-item-target', 'true')
    await page.keyboard.press('Escape')
    await expect(copy).toHaveCount(0)
    await expect(board.locator('[data-held]')).toHaveCount(0)
    await expect(board.locator('[data-item-target]')).toHaveCount(0)
    await page.mouse.move(grab.x, grab.y, { steps: 4 })
    await page.mouse.up()
    await waitFrames(page, 3)
    await expect(telemetry).toContainText(start)
    await expect(telemetry).toContainText('opened:none')
  })

  await test.step('let go outside every lane, on a place that does not take it, the card stays where it was', async () => {
    await takeCard(page, card('t-2'))
    await page.mouse.move(outside.x + 30, outside.y + outside.height / 2, { steps: 8 })
    await expect(copy).toHaveCount(1)
    await expect(board.locator('[data-item-target]')).toHaveCount(0)
    await page.mouse.up()
    await expect(copy).toHaveCount(0)
    await waitFrames(page, 3)
    await expect(telemetry).toContainText(start)
    await expect(telemetry).toContainText('opened:none')
  })

  await test.step('a place written for the drag of the browser hears the card with its data, and gets it when it cancels dragover', async () => {
    await place.evaluate((found, type) => {
      const node = found as HTMLElement
      const heard: string[] = []
      ;(window as unknown as { __boardHeard: string[] }).__boardHeard = heard
      for (const name of ['dragenter', 'dragover', 'dragleave', 'drop'] as const) {
        node.addEventListener(name, (e) => {
          // As a place does: a move between its own parts is neither an entry nor a leave.
          if (name !== 'dragover' && name !== 'drop' && e.relatedTarget instanceof Node && node.contains(e.relatedTarget)) return
          if (name === 'dragover') e.preventDefault()
          const carries = Array.from(e.dataTransfer?.types ?? []).includes(type)
          // Let go on the place, it reads the card's key and what the app added with `itemData`.
          const entry = `${name}:${carries ? (name === 'drop' ? `${e.dataTransfer?.getData(type)}/${e.dataTransfer?.getData('application/x-bench-task')}` : 'card') : 'nothing'}`
          if (heard.at(-1) !== entry) heard.push(entry)
        })
      }
      for (const name of ['dragstart', 'dragend'] as const) {
        window.addEventListener(name, (e) => heard.push(`${name}:${(e.target as Element).closest?.('[data-item-key]')?.getAttribute('data-item-key') ?? 'elsewhere'}`), true)
      }
    }, BOARD_ITEM_TYPE)
    const heard = () => page.evaluate(() => (window as unknown as { __boardHeard: string[] }).__boardHeard)

    await takeCard(page, card('t-3'))
    await page.mouse.move(outside.x + 30, outside.y + outside.height / 2, { steps: 8 })
    await page.mouse.up()
    await expect(copy).toHaveCount(0)
    expect(await heard()).toEqual(['dragstart:t-3', 'dragenter:card', 'dragover:card', 'drop:t-3/SIG-108', 'dragend:t-3'])
    await expect(telemetry).toContainText(start)

    // Passing over the place and coming back to a lane: the place hears the card leave, and the lane gets it.
    await page.evaluate(() => { (window as unknown as { __boardHeard: string[] }).__boardHeard.length = 0 })
    await takeCard(page, card('t-3'))
    await page.mouse.move(outside.x + 30, outside.y + outside.height / 2, { steps: 8 })
    const done = await boxOf(lane('done'))
    await page.mouse.move(done.x + done.width / 2, done.y + 90, { steps: 8 })
    await page.mouse.up()
    expect(await heard()).toEqual(['dragstart:t-3', 'dragenter:card', 'dragover:card', 'dragleave:card', 'dragend:t-3'])
    await expect(telemetry).toContainText('order:todo(t-1,t-2)|progress(t-4)|done(t-3)')
  })
  assertNoErrors()
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(`A card held still near the far edge of a board too wide for its frame scrolls the board to its last lane (${dir})`, async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'board', { dir })
    // Wide enough for the board to keep its lanes side by side (640px and more), too narrow for the three of them.
    await setStageWidth(page, 720)
    const board = stage.locator('[data-slot="board"]')
    const telemetry = stage.getByTestId('board-telemetry')
    const row = board.locator('[data-scroll-x]')
    const card = (key: string) => board.locator(`[data-slot="board-item"][data-item-key="${key}"]`)
    const lane = (id: string) => board.locator(`[data-slot="board-column"][data-column-id="${id}"]`)
    const scrolled = () => row.evaluate((node) => ({ at: Math.abs(node.scrollLeft), end: node.scrollWidth - node.clientWidth }))
    expect((await scrolled()).end, 'the lanes do not fit the frame').toBeGreaterThan(40)
    expect((await scrolled()).at).toBe(0)

    const { grab } = await takeCard(page, card('t-1'))
    await expect(board, 'the card is in the hand').toHaveAttribute('data-dragging', '')
    const frame = await boxOf(row)
    // The last lane is at the end of the row: on the right, on the left where the page is written from the right.
    const edge = dir === 'rtl' ? frame.x + 6 : frame.x + frame.width - 6
    await page.mouse.move(edge, grab.y + 30, { steps: 10 })
    // The pointer does not move again: the board scrolls by the frame, to the end.
    await expect.poll(async () => (await scrolled()).at, { timeout: 5000 }).toBeGreaterThan(40)
    await expect.poll(async () => { const now = await scrolled(); return now.end - now.at }, { timeout: 5000 }).toBeLessThanOrEqual(1)
    // The lane that scrolled under the still pointer is the one that lights.
    await expect(lane('done')).toHaveAttribute('data-item-target', 'true')
    await page.mouse.up()
    await expect(telemetry).toContainText('order:todo(t-2,t-3)|progress(t-4)|done(t-1)')
    await expect(page.locator('[data-slot="board-drag-preview"]')).toHaveCount(0)
    assertNoErrors()
  })
}

type CardFrame = { held: boolean; said: string; at: Record<string, { x: number; y: number } | null> }

/** Starts noting, on every frame, whether a card is in the hand and where the named cards are. Returns what stops it. */
async function watchCards(page: Page, keys: readonly string[]): Promise<() => Promise<CardFrame[]>> {
  await page.evaluate((wanted) => {
    const seen = window as unknown as { __cardFrames: CardFrame[]; __cardFramesOn: boolean }
    seen.__cardFrames = []
    seen.__cardFramesOn = true
    const frame = () => {
      if (!seen.__cardFramesOn) return
      const at: CardFrame['at'] = {}
      for (const key of wanted) {
        const box = document.querySelector(`[data-slot="board-item"][data-item-key="${key}"]`)?.getBoundingClientRect()
        at[key] = box ? { x: box.left, y: box.top } : null
      }
      const said = document.querySelector('[data-testid="board-telemetry"]')?.textContent ?? ''
      seen.__cardFrames.push({ held: document.querySelector('[data-slot="board-drag-preview"]') !== null, said, at })
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }, keys)
  return () =>
    page.evaluate(() => {
      const seen = window as unknown as { __cardFrames: CardFrame[]; __cardFramesOn: boolean }
      seen.__cardFramesOn = false
      return seen.__cardFrames
    })
}

/**
 * What the frames show from the one in which the card was let go: `still` cards are where they end, `sliding` ones
 * go from where they were to where they end without a jump, a step back or a step too far (with `moving` off they
 * too are where they end), and `untouched` ones never move at all. `nth` is which card let go the frames saw (the
 * first, by default). Returns the frame that card was let go in.
 */
function expectDrop(frames: CardFrame[], cards: { still: string[]; sliding: string[]; untouched: string[] }, moving: boolean, nth = 0): CardFrame {
  const drops = frames.flatMap((frame, i) => (i > 0 && frames[i - 1]!.held && !frame.held ? [i] : []))
  expect(drops.length, 'the frames saw the card held, then let go').toBeGreaterThan(nth)
  const letGo = drops[nth]!
  const after = frames.slice(letGo)
  expect(after.length, 'and after it was let go').toBeGreaterThan(20)
  const place = (frame: CardFrame, key: string) => {
    const at = frame.at[key]
    expect(at, `${key} is drawn`).not.toBeNull()
    return at!
  }
  const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)
  const end = frames.at(-1)!
  const before = frames[letGo - 1]!
  for (const key of cards.still) {
    const off = after.map((frame) => far(place(frame, key), place(end, key)))
    expect(Math.max(...off), `${key} is in its place in the frame it is let go, and stays there`).toBeLessThan(0.75)
  }
  for (const key of cards.untouched) {
    const off = frames.map((frame) => far(place(frame, key), place(end, key)))
    expect(Math.max(...off), `${key}, in a lane nothing changed in, never moves`).toBeLessThan(0.75)
  }
  for (const key of cards.sliding) {
    const whole = far(place(before, key), place(end, key))
    expect(whole, `${key} has a new place`).toBeGreaterThan(20)
    const left = after.map((frame) => far(place(frame, key), place(end, key)))
    if (!moving) {
      expect(Math.max(...left), `${key} is in its new place at once`).toBeLessThan(0.75)
      continue
    }
    expect(left[0]!, `${key} starts from where it was`).toBeGreaterThan(whole / 2)
    expect(left.some((d) => d > 2 && d < whole - 2), `${key} is seen on the way`).toBe(true)
    expect(Math.max(...left), `${key} never goes further than where it was`).toBeLessThan(whole + 0.75)
    left.forEach((d, i) => {
      if (i > 0) expect(d, `${key} never steps back (frame ${i})`).toBeLessThanOrEqual(left[i - 1]! + 0.75)
    })
    expect(left.at(-1)!, `${key} ends in its place`).toBeLessThan(0.75)
  }
  return frames[letGo]!
}

for (const moving of [true, false]) {
  test(`A card let go is in its place in that frame and ${moving ? 'the cards around it slide to theirs' : 'with reduced motion so are the others'}`, async ({ page }) => {
    if (moving) await page.emulateMedia({ reducedMotion: 'no-preference' })
    const { stage, assertNoErrors } = await openBench(page, 'board', moving ? { motion: 'premium' } : undefined)
    const board = stage.locator('[data-slot="board"]')
    const telemetry = stage.getByTestId('board-telemetry')
    const card = (key: string) => board.locator(`[data-slot="board-item"][data-item-key="${key}"]`)
    const copy = page.locator('[data-slot="board-drag-preview"]')
    await expect(telemetry).toContainText('order:todo(t-1,t-2,t-3)|progress(t-4)|done()')

    // In its own lane, under the last card: the two it passed rise, the card of the other lane never moves.
    let stop = await watchCards(page, ['t-1', 't-2', 't-3', 't-4'])
    await takeCard(page, card('t-1'))
    const last = await boxOf(card('t-3'))
    await page.mouse.move(last.x + last.width / 2, last.y + last.height - 4, { steps: 8 })
    await expect(card('t-3')).toHaveAttribute('data-insert', 'after')
    await waitFrames(page, 3)
    await page.mouse.up()
    await expect(telemetry).toContainText('order:todo(t-2,t-3,t-1)|progress(t-4)|done()')
    await expect(copy).toHaveCount(0)
    await waitFrames(page, 45)
    expectDrop(await stop(), { still: ['t-1'], sliding: ['t-2', 't-3'], untouched: ['t-4'] }, moving)

    // In another lane, above its card: that card makes room, and the cards of the lane it left close up.
    stop = await watchCards(page, ['t-2', 't-3', 't-1', 't-4'])
    await takeCard(page, card('t-2'))
    const other = await boxOf(card('t-4'))
    await page.mouse.move(other.x + other.width / 2, other.y + other.height / 4, { steps: 10 })
    await expect(card('t-4')).toHaveAttribute('data-insert', 'before')
    await waitFrames(page, 3)
    await page.mouse.up()
    await expect(telemetry).toContainText('order:todo(t-3,t-1)|progress(t-2,t-4)|done()')
    await expect(copy).toHaveCount(0)
    await waitFrames(page, 45)
    expectDrop(await stop(), { still: ['t-2'], sliding: ['t-3', 't-1', 't-4'], untouched: [] }, moving)
    await expect(card('t-2')).toHaveCount(1)
    await expect(telemetry).toContainText('opened:none')
    assertNoErrors()
  })
}

test('While an app that saves elsewhere has not answered, a card let go stays where it was let go, and a refusal puts it back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'board', { motion: 'premium' })
  const board = stage.locator('[data-slot="board"]')
  const telemetry = stage.getByTestId('board-telemetry')
  const card = (key: string) => board.locator(`[data-slot="board-item"][data-item-key="${key}"]`)
  const rows = (id: string) => board.locator(`[data-slot="board-column"][data-column-id="${id}"] [data-slot="board-items"] > ul > li`)
  const answers = (answer: 'late' | 'refused') => page.evaluate((value) => { document.documentElement.dataset.boardAnswer = value }, answer)
  /** Takes a card and lets it go above the last card of the other lane. */
  const carry = async (key: string) => {
    await takeCard(page, card(key))
    const other = await boxOf(card('t-4'))
    await page.mouse.move(other.x + other.width / 2, other.y + other.height / 4, { steps: 10 })
    await expect(card('t-4')).toHaveAttribute('data-insert', 'before')
    await waitFrames(page, 3)
    await page.mouse.up()
  }

  // Two cards are let go before the app answers for either. In the frame each is let go the app's order is the old
  // one and the card is where it ends, and it stays there through the other card's move and through the answer:
  // neither is ever drawn back in the lane it left.
  await answers('late')
  let stop = await watchCards(page, ['t-1', 't-2', 't-3', 't-4'])
  await carry('t-1')
  await takeCard(page, card('t-3'))
  const empty = await boxOf(board.locator('[data-slot="board-column"][data-column-id="done"]'))
  await page.mouse.move(empty.x + empty.width / 2, empty.y + 90, { steps: 10 })
  await expect(board.locator('[data-slot="board-column"][data-column-id="done"]')).toHaveAttribute('data-item-target', 'true')
  await waitFrames(page, 3)
  await page.mouse.up()
  await expect(rows('todo')).toHaveCount(1)
  await expect(rows('progress')).toHaveCount(2)
  await expect(rows('done')).toHaveCount(1)
  await expect(telemetry).toContainText('order:todo(t-1,t-2,t-3)|progress(t-4)|done()')
  await page.evaluate(() => window.dispatchEvent(new Event('board-answer')))
  await expect(telemetry).toContainText('order:todo(t-2)|progress(t-1,t-4)|done(t-3)')
  await waitFrames(page, 30)
  const waited = await stop()
  const first = expectDrop(waited, { still: ['t-1'], sliding: ['t-2', 't-4'], untouched: [] }, true)
  const second = expectDrop(waited, { still: ['t-1', 't-3', 't-2', 't-4'], sliding: [], untouched: [] }, true, 1)
  for (const frame of [first, second]) expect(frame.said, 'the app had not answered when the card was let go').toContain('order:todo(t-1,t-2,t-3)|progress(t-4)|done()')

  // The app refuses after 80 ms, while the room the card left is still closing: the card is drawn in the other lane
  // when it is let go, then it is back where it was, whole, and nothing of the two moves is left on the board.
  await answers('refused')
  await page.mouse.move(2, 2)
  const home = await boxOf(card('t-2'))
  stop = await watchCards(page, ['t-2'])
  await carry('t-2')
  await waitFrames(page, 70)
  const frames = await stop()
  const taken = frames.findIndex((frame) => frame.held)
  expect(taken, 'frames were seen while the card was held').toBeGreaterThanOrEqual(0)
  const letGo = frames.find((frame, i) => i > taken && !frame.held)
  expect(letGo?.at['t-2']?.x ?? home.x, 'let go, the card is drawn in the lane it was let go in').toBeGreaterThan(home.x + home.width / 2)
  await expect(telemetry).toContainText('order:todo(t-2)|progress(t-1,t-4)|done(t-3)')
  await expect(card('t-2')).toHaveCount(1)
  const back = await boxOf(card('t-2'))
  expect(Math.abs(back.x - home.x), 'the refused card is back in its lane').toBeLessThan(0.75)
  expect(Math.abs(back.y - home.y), 'in its place').toBeLessThan(0.75)
  expect(Math.abs(back.height - home.height), 'and as tall as it was').toBeLessThan(0.75)
  await expect(rows('todo'), 'no room is left closing in the lane it came back to').toHaveCount(1)
  await expect(rows('progress'), 'nor in the lane it was let go in').toHaveCount(2)
  await expect(telemetry).toContainText('opened:none')
  assertNoErrors()
})

test('Board lanes, concentric cards, hover-reveal actions, keyboard reorder and adaptivity work cleanly', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'board')
  const telemetry = stage.getByTestId('board-telemetry')
  const board = stage.locator('[data-slot="board"]')
  await expect(board).toBeVisible()

  await test.step('lanes align to a uniform baseline, cards use concentric radii, and empty columns display 0 cleanly', async () => {
    const lanes = board.locator('[data-slot="board-column"]')
    await expect(lanes).toHaveCount(3)

    // Uniform stretched column heights across populated and empty lanes.
    const heights = await lanes.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)))
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1)

    // Empty column shows `0` count and calm borderless empty text at rest.
    const doneLane = board.locator('[data-slot="board-column"][data-column-id="done"]')
    await expect(doneLane.locator('[data-slot="count"]')).toHaveText('0')
    await expect(doneLane.locator('[data-slot="board-empty"]')).toBeVisible()
    await expect(doneLane.locator('[data-slot="board-empty"]')).toHaveCSS('border-top-style', 'solid')
    await expect(doneLane.locator('[data-slot="board-empty"]')).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')

    // Concentric radii: outer lane radius > inner card radius.
    const radii = await board.evaluate((root) => {
      const lane = root.querySelector('[data-slot="board-column"]')!
      const item = root.querySelector('[data-slot="board-item"]')!
      return {
        lane: parseFloat(getComputedStyle(lane).borderTopLeftRadius),
        item: parseFloat(getComputedStyle(item).borderTopLeftRadius),
      }
    })
    expect(radii.lane).toBeGreaterThan(radii.item)

    // Legacy `facts` card renders a middot separator between plain facts.
    const factsCard = board.locator('[data-slot="board-item"][data-item-key="t-2"]')
    await expect(factsCard.locator('[data-slot="board-card-facts"]')).toContainText('A11y')
    await expect(factsCard.locator('[data-slot="board-card-facts"]')).toContainText('·')
    await expect(factsCard.locator('[data-slot="board-card-facts"]')).toContainText('Leo')
    await expect(factsCard.locator('[data-slot="board-card-actions"]')).toHaveCSS('opacity', '1')
  })

  await test.step('fine-pointer card actions stay quiet at rest and reveal cleanly on hover, focus and open menu', async () => {
    const firstCard = board.locator('[data-slot="board-item"][data-item-key="t-1"]')
    const actions = firstCard.locator('[data-slot="board-card-actions"]')
    await expect(actions).toHaveCSS('opacity', '0')

    await firstCard.hover()
    await expect(actions).toHaveCSS('opacity', '1')

    // Move away, then focus the move button via keyboard: actions stay visible while focused.
    await page.mouse.move(0, 0)
    await expect(actions).toHaveCSS('opacity', '0')
    const moveBtn = firstCard.getByRole('button', { name: 'Move Finalize onboarding copy' })
    await moveBtn.focus()
    await expect(actions).toHaveCSS('opacity', '1')

    // Clicking the card title opens the card; clicking its checkbox does not trigger card open.
    await firstCard.getByRole('button', { name: 'Finalize onboarding copy', exact: true }).click()
    await expect(telemetry).toContainText('opened:t-1')

    const checkCard = board.locator('[data-slot="board-item"][data-item-key="t-3"]')
    const checkbox = checkCard.getByRole('checkbox', { name: 'Complete Confirm checklist items' })
    await checkbox.locator('..').click()
    await expect(checkbox).toBeChecked()
    await expect(telemetry).toContainText('opened:t-1')
  })

  await test.step('keyboard move menu moves a card to another lane, updates counts and restores focus', async () => {
    const firstCard = board.locator('[data-slot="board-item"][data-item-key="t-1"]')
    const moveBtn = firstCard.getByRole('button', { name: 'Move Finalize onboarding copy' })
    await moveBtn.focus()
    await moveBtn.press('Enter')

    const doneOption = page.getByRole('menuitem', { name: 'Done' })
    await expect(doneOption).toBeVisible()
    await doneOption.click()

    const doneLane = board.locator('[data-slot="board-column"][data-column-id="done"]')
    await expect(doneLane.locator('[data-slot="count"]')).toHaveText('1')
    await expect(doneLane.locator('[data-slot="board-item"][data-item-key="t-1"]')).toBeVisible()
    await expect(doneLane.getByRole('button', { name: 'Move Finalize onboarding copy' })).toBeFocused()
    await expect(doneLane.locator('[data-slot="board-card-title"]')).toHaveAttribute('data-done', '')
  })

  await test.step('column footer quick-add appends a card right under the existing list', async () => {
    const progressLane = board.locator('[data-slot="board-column"][data-column-id="progress"]')
    await progressLane.getByRole('button', { name: 'Add card to In progress' }).click()
    await expect(progressLane.locator('[data-slot="count"]')).toHaveText('2')
    await expect(progressLane.getByText('Quick card 1')).toBeVisible()
    await expect(telemetry).toContainText('added:1')
  })

  await test.step('responsive sweep across desktop/tablet/compact widths, light/dark and RTL passes audit cleanly', async () => {
    await expectContainedBoard(stage)
    await expectCleanAudit(page)

    for (const width of [960, 560, 340]) {
      await setStageWidth(page, width)
      await waitFrames(page, 2)
      await expectContainedBoard(stage)
      await expectCleanAudit(page)
    }
    await setStageWidth(page, null)

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await waitFrames(page, 2)
    await expect(telemetry).toContainText('added:1')
    await expect(board.locator('[data-slot="board-column"][data-column-id="done"] [data-slot="count"]')).toHaveText('1')
  })

  assertNoErrors()
})

test.describe('Board on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('mobile chip strip switches lanes, card actions stay visible at 44px and audit passes in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'board')
    const board = stage.locator('[data-slot="board"]')
    await expect(board).toBeVisible()

    // Narrow touch shows column chips and keeps move buttons visible & >= 44px touch-sized.
    const chips = board.locator('[data-slot="board-chips"]')
    await expect(chips).toBeVisible()
    const firstActions = board.locator('[data-slot="board-item"][data-item-key="t-1"] [data-slot="board-card-actions"]')
    await expect(firstActions).toHaveCSS('opacity', '1')
    const moveBtn = board.getByRole('button', { name: 'Move Finalize onboarding copy' })
    const btnBox = await moveBtn.boundingBox()
    expect(btnBox).not.toBeNull()
    expect(btnBox!.width).toBeGreaterThanOrEqual(43.5)
    expect(btnBox!.height).toBeGreaterThanOrEqual(43.5)

    // Tapping a chip switches to that column.
    await chips.getByRole('button', { name: 'In progress' }).tap()
    await expect(chips.getByRole('button', { name: 'In progress' })).toHaveAttribute('aria-pressed', 'true')

    await expectContainedBoard(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})

test('With motion a card moved to another lane lands there, coming down into its place, while the cards drawn at load and a new card stay still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'board', { motion: 'premium' })
  const board = stage.locator('[data-slot="board"]')
  await expect(board).toBeVisible()
  const card = (key: string) => board.locator(`[data-slot="board-item"][data-item-key="${key}"]`)
  /** The card's offset from where it rests, every frame for a while after `act`. */
  const offsets = async (key: string, act: () => Promise<void>) => {
    const sampling = board.evaluate(
      (node, wanted) =>
        new Promise<number[]>((done) => {
          const seen: number[] = []
          const start = performance.now()
          const frame = () => {
            const el = node.querySelector<HTMLElement>(`[data-slot="board-item"][data-item-key="${wanted}"]`)
            const moved = (box: Element) => {
              const style = getComputedStyle(box)
              const by = style.translate === 'none' ? 0 : Number.parseFloat(style.translate.split(' ')[1] ?? '0') || 0
              return by + (style.transform === 'none' ? 0 : new DOMMatrixReadOnly(style.transform).m42)
            }
            const li = el?.closest('li')
            if (el && li) seen.push(moved(el) + moved(li))
            if (performance.now() - start < 600) requestAnimationFrame(frame)
            else done(seen)
          }
          requestAnimationFrame(frame)
        }),
      key,
    )
    await act()
    return sampling
  }

  await expect(board.locator('li[style]')).toHaveCount(0)
  const moveBtn = card('t-1').getByRole('button', { name: 'Move Finalize onboarding copy' })
  await moveBtn.focus()
  await moveBtn.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'Done' })).toBeVisible()
  const landed = await offsets('t-1', () => page.getByRole('menuitem', { name: 'Done' }).click())
  const doneLane = board.locator('[data-slot="board-column"][data-column-id="done"]')
  await expect(doneLane.getByRole('button', { name: 'Move Finalize onboarding copy' })).toBeFocused()
  expect(Math.min(...landed), 'the card starts above its place').toBeLessThan(-1)
  expect(Math.min(...landed), 'by at most the travel of a card').toBeGreaterThanOrEqual(-8.5)
  expect(Math.abs(landed.at(-1)!), 'and rests in it').toBeLessThan(0.5)

  const progressLane = board.locator('[data-slot="board-column"][data-column-id="progress"]')
  const added = await offsets('added-1', async () => {
    await progressLane.getByRole('button', { name: 'Add card to In progress' }).click()
  })
  await expect(progressLane.getByText('Quick card 1')).toBeVisible()
  expect(added.every((y) => Math.abs(y) < 0.5), 'a card added to a lane does not land').toBe(true)
  await assertNoErrors()
})

test('A board as wide as its page starts and ends at the page margin, scrolls up to the edges, and keeps its actions and facts in line', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 })
  const { stage, assertNoErrors } = await openBench(page, 'board')
  const board = stage.locator('[data-slot="board"]')
  const row = board.locator('[data-scroll-x]')
  await stage.getByRole('button', { name: 'As wide as the page' }).click()

  await test.step('the folded lane and the last one keep the margin, and between them the lanes reach the edges', async () => {
    const frame = await boxOf(board)
    const folded = await boxOf(board.locator('[data-slot="board-drop-column"]'))
    expect(Math.abs(folded.x - frame.x - 16), 'the first lane starts at the margin').toBeLessThan(0.75)
    const lane = await boxOf(board.locator('[data-column-id="todo"]'))
    expect(Math.abs(folded.y - lane.y)).toBeLessThan(0.75)
    expect(Math.abs(folded.height - lane.height)).toBeLessThan(0.75)
    await setStageWidth(page, 700)
    await row.evaluate((node) => { node.scrollLeft = node.scrollWidth })
    const narrower = await boxOf(board)
    const last = await boxOf(board.locator('[data-column-id="done"]'))
    expect(Math.abs(narrower.x + narrower.width - last.x - last.width - 16), 'the last lane ends at the margin').toBeLessThan(0.75)
    const edge = await boxOf(row)
    expect(Math.abs(edge.width - narrower.width), 'the lanes scroll up to the edges').toBeLessThan(0.75)
    await setStageWidth(page, null)
  })

  await test.step('the grip of a lane takes no room: it shows with the pointer on the heading and moves nothing', async () => {
    const heading = board.locator('[data-column-id="todo"] [data-slot="board-column-heading"]')
    const grip = heading.locator('[data-slot="board-column-grip"]')
    const name = await boxOf(heading.getByRole('heading'))
    await expect(grip).toHaveCSS('opacity', '0')
    await heading.hover()
    await expect(grip).toHaveCSS('opacity', '1')
    expect(await boxOf(heading.getByRole('heading'))).toEqual(name)
    const mark = await boxOf(grip)
    expect(mark.x + mark.width, 'before the name, over nothing').toBeLessThanOrEqual(name.x)
  })

  await test.step('what a card says stands on one line, also what answers a press', async () => {
    const facts = board.locator('[data-item-key="t-2"] [data-slot="board-card-fact"]')
    await expect(facts).toHaveCount(3)
    const boxes = await facts.evaluateAll((nodes) => nodes.map((node) => { const box = node.getBoundingClientRect(); return box.y + box.height / 2 }))
    expect(Math.max(...boxes) - Math.min(...boxes)).toBeLessThanOrEqual(1)
    await facts.nth(2).click()
    await expect(stage.getByTestId('board-telemetry')).toContainText('opened:label')
  })
  await expectCleanAudit(page)
  assertNoErrors()
})
