// Per-component Playwright E2E suite for `BodyProgress`: the still outline that stands until the figure in 3D is there
// (and stays without WebGL 2 or without `DecompressionStream`), the number as a progress bar with a name and a value in
// words, 0% and 100% inside the stage and clear of the title, the phase with nothing to measure, who the figure is and
// how it stands, a drag and the keys that turn it, the words and the buttons under it, the lit colour of every theme and
// its contrast, a page that asks for no frame while nothing changes, the first filling in Rich and its absence in Calm and
// under reduced motion, a lost graphics context, forced colours, live resizing, light, dark, RTL and a 390x844 touch audit.
// The figure is drawn only where the browser has WebGL 2: the steps that need it ask the page first and run on a figure
// that is live; everything else runs in both states. That the filling plays once for each figure of a page, also after
// the part is mounted again, is in `test/body-progress-scene.test.tsx`.
import { expect, test, type Locator, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  touchSwipe,
  waitFrames,
  type OpenBenchOptions,
} from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'

const THEMES = ['dreamdiver', 'neotokyo', 'margin', 'kinetic', 'ashfall', 'meridian', 'brera', 'andante', 'velina', 'lume'] as const
const NOT_DRAWN = 'needs WebGL 2 and DecompressionStream, which this browser does not give'

/** The part and what is in it, on an open bench. */
function parts(stage: Locator) {
  const root = stage.locator('[data-slot="body-progress"]')
  const slot = (name: string) => root.locator(`[data-slot="body-progress-${name}"]`)
  return {
    root,
    ground: slot('stage'),
    still: slot('still'),
    figure: slot('figure'),
    glow: slot('glow'),
    number: slot('value'),
    line: slot('line').locator('path'),
    title: root.getByRole('heading', { name: 'Cutting' }),
    bar: root.getByRole('progressbar', { name: 'Way to 76 kg', exact: true }),
    turn: root.getByRole('slider', { name: 'Turn the figure', exact: true }),
    /** A button of the bench, outside the part: a value, a person or a stance. */
    choose: (name: string) => stage.getByRole('button', { name, exact: true }).click(),
  }
}

/** Whether this browser can draw the figure at all. */
const canDraw = (page: Page) => page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')) && 'DecompressionStream' in window)

/** Opens the bench and waits for the figure where there can be one. Answers whether it is live. */
async function openFigure(page: Page, options: OpenBenchOptions = {}) {
  const session = await openBench(page, 'body-progress', { theme: 'kinetic', ...options })
  const part = parts(session.stage)
  const live = await canDraw(page)
  if (live) await expect(part.root).toHaveAttribute('data-live', '', { timeout: 20_000 })
  return { ...session, part, live }
}

/** Where the line of the number ends, from the middle of the figure with the arms raised, as a share of the stage's width. */
const reached = (part: ReturnType<typeof parts>) => part.line.evaluate((path) => {
  const end = Number(/L([\d.]+) [\d.]+$/.exec(path.getAttribute('d') ?? '')?.[1] ?? Number.NaN)
  return end / path.closest('[data-slot="body-progress-stage"]')!.clientWidth - 0.675
})

const box = async (el: Locator) => (await el.boundingBox())!
const turned = async (turn: Locator) => Number(await turn.getAttribute('aria-valuenow'))

/** What is drawn of the figure, read from the copy the light around it is made of: how many pixels, their middle across (0 to 1) and a sum that changes with the picture. */
const drawn = (glow: Locator) => glow.evaluate((node) => {
  const canvas = node as HTMLCanvasElement
  const { width, height } = canvas
  if (!width || !height) return { pixels: 0, middle: 0, sum: 0 }
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height)
  let pixels = 0
  let across = 0
  let sum = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 40) continue
    pixels++
    across += (i / 4) % width
    sum = (sum * 31 + data[i]! + data[i + 1]! * 3 + (i / 4)) % 1_000_003
  }
  return { pixels, middle: pixels ? across / pixels / width : 0, sum }
})

/** The number and what is under it stay inside the stage, and the number under the title. */
async function expectNumberInPlace(part: ReturnType<typeof parts>, when: string) {
  const [stage, number, title, tag] = [await box(part.ground), await box(part.number), await box(part.title), await box(part.root.locator('[data-slot="body-progress-tag"]'))]
  expect(number.y, `${when}: the number is not over the title`).toBeGreaterThanOrEqual(title.y + title.height - 0.5)
  expect(tag.y + tag.height, `${when}: the words under the number end in the stage`).toBeLessThanOrEqual(stage.y + stage.height + 0.5)
  expect(number.x, when).toBeGreaterThanOrEqual(stage.x)
  expect(number.x + number.width, when).toBeLessThanOrEqual(stage.x + stage.width)
}

/** Writes down every number the part shows, from before the page loads. */
async function recordNumbers(page: Page) {
  await page.addInitScript(() => {
    const shown: string[] = []
    ;(window as unknown as { __shown: string[] }).__shown = shown
    new MutationObserver(() => {
      const text = document.querySelector('[data-slot="body-progress-value"]')?.textContent ?? ''
      if (text && shown.at(-1) !== text) shown.push(text)
    }).observe(document, { subtree: true, childList: true, characterData: true })
  })
}
const numbersShown = (page: Page) => page.evaluate(() => (window as unknown as { __shown: string[] }).__shown.map((text) => Number.parseInt(text, 10)))

/** Counts the frames the page asks for, from before it loads. */
async function countFrames(page: Page) {
  await page.addInitScript(() => {
    const ask = window.requestAnimationFrame.bind(window)
    const count = { asked: 0 }
    ;(window as unknown as { __frames: typeof count }).__frames = count
    window.requestAnimationFrame = (then) => { count.asked++; return ask(then) }
  })
}
/** The frames asked for in a third of a second in which nobody does anything. */
async function framesWhileIdle(page: Page): Promise<number> {
  const asked = () => page.evaluate(() => (window as unknown as { __frames: { asked: number } }).__frames.asked)
  await page.waitForTimeout(150)
  const before = await asked()
  await page.waitForTimeout(350)
  return (await asked()) - before
}

test('BodyProgress stands as an outline until the figure is there, then says, lights and turns it', async ({ page }) => {
  await countFrames(page)
  // The packed figure is held back, so the page is seen as it is before one arrives. Its file keeps the figure's name in a build too.
  let arrive = () => {}
  const held = new Promise<void>((resolve) => { arrive = resolve })
  await page.route(/male-lean/, async (route) => { await held; await route.continue() })
  const { stage, assertNoErrors } = await openBench(page, 'body-progress', { theme: 'kinetic' })
  const part = parts(stage)
  const live = await canDraw(page)

  await test.step('before the figure arrives the outline stands lit to its level, with the number and no control to turn it', async () => {
    await expect(part.root).not.toHaveAttribute('data-live')
    await expect(part.still).toBeVisible()
    await expect(part.figure).toBeHidden()
    await expect(part.turn).toHaveCount(0)
    await expect(part.number).toHaveText('29%')
    await expect(part.bar).toHaveAttribute('aria-valuenow', '29')
    const [outline, ground] = [await box(part.still.locator('g > path').first()), await box(part.ground)]
    expect(outline.height).toBeGreaterThan(ground.height * 0.7)
    // The line of the number goes from the words to the leg it stands at.
    const line = await box(part.line)
    expect(line.x + line.width).toBeGreaterThan(outline.x)
    expect(line.x + line.width).toBeLessThan(outline.x + outline.width / 2)
  })
  const before = await box(part.number)

  await test.step('the figure takes the place of the outline, and the number does not move', async () => {
    arrive()
    if (!live) return
    await expect(part.root).toHaveAttribute('data-live', '', { timeout: 20_000 })
    await expect(part.still).toBeHidden()
    await expect(part.figure).toBeVisible()
    await expect(part.turn).toBeVisible()
    expect(await box(part.number)).toEqual(before)
    const { pixels, middle } = await drawn(part.glow)
    expect(pixels).toBeGreaterThan(500)
    expect(middle).toBeGreaterThan(0.55)
  })

  await test.step('the number is a progress bar with a name, a value and the value in words', async () => {
    await expect(part.bar).toHaveAttribute('aria-valuemin', '0')
    await expect(part.bar).toHaveAttribute('aria-valuemax', '100')
    await expect(part.bar).toHaveAttribute('aria-valuetext', '29%')
    // The drawing is for the eyes only.
    for (const el of [part.still, part.figure, part.glow]) await expect(el).toHaveAttribute('aria-hidden', 'true')
  })

  await test.step('a change of the value moves the number up with the level, and at 0% and 100% it stays clear of the title and in the stage', async () => {
    let last = Infinity
    for (const [name, now] of [['0%', '0'], ['29%', '29'], ['62%', '62'], ['100%', '100']] as const) {
      await part.choose(name)
      await expect(part.number).toHaveText(name)
      await expect(part.bar).toHaveAttribute('aria-valuenow', now)
      await expect(part.bar).toHaveAttribute('aria-valuetext', name)
      await expectNumberInPlace(part, name)
      const { y } = await box(part.number)
      expect(y, name).toBeLessThan(last)
      last = y
    }
  })

  await test.step('a phase with nothing to measure has no number, no line and no progress bar, and keeps its words', async () => {
    await part.choose('none')
    await expect(part.root.getByRole('progressbar', { name: 'Way to 76 kg' })).toHaveCount(0)
    await expect(part.number).toBeHidden()
    await expect(part.line).toHaveAttribute('d', '')
    await expect(part.root.getByText('Weight steady')).toBeVisible()
    if (live) await expect(part.turn).toBeVisible()
    await part.choose('29%')
    await expect(part.bar).toHaveAttribute('aria-valuenow', '29')
    await expect(part.number).toHaveText('29%')
  })

  await test.step('another person or another stance is another figure, at the same level', async () => {
    const outline = part.still.locator('g > path').first()
    const seen = new Set([await outline.getAttribute('d')])
    const drawings = new Set(live ? [(await drawn(part.glow)).sum] : [])
    for (const name of ['female', 'strong', 'neutral', 'relaxed']) {
      await part.choose(name)
      seen.add(await outline.getAttribute('d'))
      if (live) {
        await expect.poll(async () => drawings.has((await drawn(part.glow)).sum), { message: `${name} is drawn`, timeout: 20_000 }).toBe(false)
        drawings.add((await drawn(part.glow)).sum)
        await expect(part.root).toHaveAttribute('data-live', '')
      }
      await expect(part.number).toHaveText('29%')
    }
    expect(seen.size).toBe(5)
    await part.choose('male')
    await part.choose('lean')
  })

  await test.step('at 100% the line of the number goes to the near hand, not to the air between the two', async () => {
    await part.choose('100%')
    if (!live) return
    await expect.poll(() => reached(part)).toBeLessThan(-0.1)
    await part.choose('29%')
  })

  await test.step('with the text at 200% on a phone the words stand over the figure, which stays whole', async () => {
    await page.setViewportSize({ width: 390, height: 1000 })
    await page.evaluate(() => { document.documentElement.style.fontSize = '32px' })
    await expect(part.line).toHaveAttribute('d', '')
    const [stage, tag] = [await box(part.ground), await box(part.root.locator('[data-slot="body-progress-tag"]'))]
    // The figure is as tall as a quarter more than the part is wide, on the light under its feet.
    expect(stage.y + stage.height - 34 - stage.width * 1.25).toBeGreaterThanOrEqual(tag.y + tag.height)
    await expectNoHorizontalOverflow(part.root)
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(part.line).not.toHaveAttribute('d', '')
  })

  await test.step('the buttons under the figure answer', async () => {
    await part.root.getByRole('button', { name: 'Goal · 0' }).click()
    await expect(part.root.getByRole('button', { name: 'Goal · 1' })).toBeVisible()
    await expect(part.root.getByRole('progressbar', { name: 'Week 5 of 12' })).toBeVisible()
  })

  await test.step('the arrows turn the figure, Shift by more, Home puts it back, and the focus stays', async () => {
    if (!live) return
    await part.turn.focus()
    expect(await turned(part.turn)).toBe(-20)
    await expect(part.turn).toHaveAttribute('aria-valuetext', '20° to the left')
    const facing = (await drawn(part.glow)).sum
    await page.keyboard.press('ArrowRight')
    await expect(part.turn).toHaveAttribute('aria-valuenow', '-5')
    await expect.poll(async () => (await drawn(part.glow)).sum, 'the figure is drawn turned').not.toBe(facing)
    await page.keyboard.press('Shift+ArrowRight')
    await expect(part.turn).toHaveAttribute('aria-valuenow', '40')
    await expect(part.turn).toHaveAttribute('aria-valuetext', '40° to the right')
    await page.keyboard.press('ArrowLeft')
    await expect(part.turn).toHaveAttribute('aria-valuenow', '25')
    // Round the back: the angle goes on from the other side, inside its bounds.
    for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight')
    expect(await turned(part.turn)).toBe(-155)
    await page.keyboard.press('Home')
    await expect(part.turn).toHaveAttribute('aria-valuenow', '-20')
    await expect.poll(async () => (await drawn(part.glow)).sum, 'the figure is back as it was').toBe(facing)
    await expect(part.turn).toBeFocused()
    await expect(part.number).toHaveText('29%')
  })

  await test.step('a drag turns the figure by as much as the mouse goes, and nothing scrolls sideways', async () => {
    if (!live) return
    const at = await box(part.turn)
    const [x, y] = [at.x + at.width / 2, at.y + at.height / 2]
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 100, y, { steps: 10 })
    await page.mouse.up()
    // 0.013 radians a pixel from 20 degrees to the left.
    await expect.poll(() => turned(part.turn)).toBeGreaterThan(45)
    expect(await turned(part.turn)).toBeLessThan(60)
    const left = await turned(part.turn)
    // Let go, the mouse turns nothing.
    await page.mouse.move(x - 40, y, { steps: 4 })
    await waitFrames(page, 2)
    expect(await turned(part.turn)).toBe(left)
    // Past the edge of the part the drag goes on.
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(at.x - 60, y, { steps: 10 })
    await page.mouse.up()
    await expect.poll(() => turned(part.turn)).toBeLessThan(left)
    expect(await page.evaluate(() => [window.scrollX, document.scrollingElement!.scrollLeft])).toEqual([0, 0])
    expect(await page.evaluate(() => getSelection()?.toString() ?? '')).toBe('')
    await part.turn.focus()
    await page.keyboard.press('Home')
  })

  await test.step('nothing moves by itself: the page asks for no frame while nobody does anything', async () => {
    expect(await framesWhileIdle(page)).toBe(0)
  })

  await test.step('written from the right, the number stands on the right and the figure on the left', async () => {
    const mirrored = async () => {
      const [ground, number, outline] = [await box(part.ground), await box(part.number), await part.still.locator('g > path').first().evaluate((el) => {
        const { x, width } = el.getBoundingClientRect()
        return x + width / 2
      })]
      return { number: (number.x + number.width / 2 - ground.x) / ground.width, figure: (outline - ground.x) / ground.width }
    }
    const ltr = await mirrored()
    expect(ltr.number).toBeLessThan(0.5)
    expect(ltr.figure).toBeGreaterThan(0.5)
    await setBenchState(page, { dir: 'rtl' })
    await expect.poll(async () => (await mirrored()).figure).toBeLessThan(0.5)
    expect((await mirrored()).number).toBeGreaterThan(0.5)
    if (live) {
      await expect.poll(async () => (await drawn(part.glow)).middle).toBeLessThan(0.45)
      const [turn, ground] = [await box(part.turn), await box(part.ground)]
      expect(turn.x).toBeCloseTo(ground.x, 0)
    }
    // The light of the ground is behind the figure on this side too.
    expect(await part.root.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('at 34%')
    for (const name of ['0%', '100%', '29%']) {
      await part.choose(name)
      await expect(part.number).toHaveText(name)
      await expectNumberInPlace(part, `${name} from the right`)
    }
    await setBenchState(page, { dir: 'ltr' })
  })

  await test.step('the lit colour is the theme’s own and stands out of the dark ground (3 to 1, as a line has to) in every theme and scheme', async () => {
    const colours = new Set<string>()
    for (const theme of THEMES) {
      for (const scheme of ['light', 'dark'] as const) {
        await setBenchState(page, { theme, scheme })
        await waitFrames(page, 3)
        const read = await part.root.evaluate((el) => {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 1
          const pen = canvas.getContext('2d', { willReadFrequently: true })!
          const paint = (colour: string) => {
            pen.clearRect(0, 0, 1, 1)
            pen.fillStyle = colour
            pen.fillRect(0, 0, 1, 1)
            return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3)
          }
          const light = (colour: number[]) => {
            const [r, g, b] = colour.map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4))
            return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
          }
          const style = getComputedStyle(el)
          const line = paint(getComputedStyle(el.querySelector('[data-slot="body-progress-line"] path')!).stroke)
          // The ground is lighter behind the figure: the lightest of its colours is the hard one.
          const inside = /(?:color|rgba?|oklab|oklch)\([^()]*\)/.exec(style.backgroundImage)![0]
          const ratios = [style.backgroundColor, inside].map((ground) => (light(line) + 0.05) / (light(paint(ground)) + 0.05))
          return { lit: paint(style.getPropertyValue('--body-lit')), line, contrast: Math.min(...ratios) }
        })
        expect(read.line, `${theme} ${scheme}: the line has the colour of the slices`).toEqual(read.lit)
        expect(read.contrast, `${theme} ${scheme}`).toBeGreaterThanOrEqual(3)
        colours.add(read.lit.join())
      }
    }
    expect(colours.size).toBeGreaterThan(5)
    await setBenchState(page, { theme: 'kinetic', scheme: 'light' })
  })

  await test.step('in forced colours the outline takes the place of the figure, with the number and its line', async () => {
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(part.still).toBeVisible()
    await expect(part.figure).toBeHidden()
    await expect(part.glow).toBeHidden()
    await expect(part.turn).toHaveCount(0)
    await expect(part.number).toBeVisible()
    await expect(part.bar).toHaveAttribute('aria-valuenow', '29')
    await page.emulateMedia({ forcedColors: 'none' })
    if (live) await expect(part.figure).toBeVisible()
  })

  await test.step('it reflows from a wide window to a small phone in both schemes and directions, with its number and its level', async () => {
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(part.number).toHaveText('29%')
        await expectNumberInPlace(part, 'resized')
        if (live) await expect(part.root).toHaveAttribute('data-live', '')
      },
    })
    for (const name of ['0%', '100%', 'none']) {
      await part.choose(name)
      await expectCleanAudit(page)
    }
  })

  assertNoErrors()
})

test('BodyProgress without WebGL 2 or DecompressionStream keeps the outline, the number and the words', async ({ page }) => {
  const without = {
    'WebGL 2': () => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        if (/webgl/i.test(kind)) return null
        return (original as (...args: unknown[]) => unknown).call(this, kind, ...rest)
      } as never
    },
    DecompressionStream: () => { delete (window as unknown as Record<string, unknown>)['DecompressionStream'] },
  }
  for (const [what, take] of Object.entries(without)) {
    await test.step(`without ${what}`, async () => {
      // Rich, where the figure would fill: what cannot be drawn does not wait at 0%.
      const own = await page.context().newPage()
      await own.emulateMedia({ reducedMotion: 'no-preference' })
      await own.addInitScript(take)
      let asked = false
      await own.route(/male-lean/, (route) => { asked = true; return route.continue() })
      const { stage, assertNoErrors } = await openBench(own, 'body-progress', { theme: 'kinetic', motion: 'premium' })
      const part = parts(stage)
      // The figure has been asked for: from here on, only the browser keeps it away.
      await expect.poll(() => asked).toBe(true)
      await expect(part.number).toHaveText('29%')
      await expect(part.root).not.toHaveAttribute('data-live')
      await expect(part.still).toBeVisible()
      await expect(part.figure).toBeHidden()
      await expect(part.turn).toHaveCount(0)
      await expect(part.bar).toHaveAttribute('aria-valuenow', '29')
      await expect(part.bar).toHaveAttribute('aria-valuetext', '29%')
      // The value and the figure still change.
      await part.choose('62%')
      await expect(part.number).toHaveText('62%')
      await expect(part.bar).toHaveAttribute('aria-valuenow', '62')
      const outline = part.still.locator('g > path').first()
      const lean = await outline.getAttribute('d')
      await part.choose('relaxed')
      await expect(outline).not.toHaveAttribute('d', lean!)
      await expect(part.still).toBeVisible()
      await expectNumberInPlace(part, what)
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(own)
      assertNoErrors()
      await own.close()
    })
  }
})

test('BodyProgress fills once in Rich, and stands at its value in Calm, with motion off and under reduced motion', async ({ page }) => {
  await recordNumbers(page)
  await countFrames(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  // The filling waits a second and a half for a figure slow to arrive: here for as long as this machine takes.
  await page.addInitScript(() => {
    const timer = window.setTimeout
    window.setTimeout = ((run: TimerHandler, ms?: number, ...rest: unknown[]) => timer(run, ms === 1500 ? 60_000 : ms, ...rest)) as typeof window.setTimeout
  })

  await test.step('Rich: the number climbs with the level to its value, which the progress bar says from the start, and then all is still', async () => {
    const { part, live, assertNoErrors } = await openFigure(page, { motion: 'premium' })
    if (!live) return
    await expect(part.bar).toHaveAttribute('aria-valuenow', '29')
    await expect.poll(async () => (await numbersShown(page)).at(-1), { timeout: 20_000 }).toBe(29)
    const shown = await numbersShown(page)
    const climbing = shown.slice(shown.lastIndexOf(0))
    expect(climbing.filter((n) => n > 0 && n < 29).length, `through ${climbing.join(', ')}`).toBeGreaterThanOrEqual(3)
    expect(climbing).toEqual([...climbing].sort((a, b) => a - b))
    // It ends facing as it stands at rest, and asks for no more frames.
    await expect.poll(() => framesWhileIdle(page), { timeout: 20_000 }).toBe(0)
    await expect(part.turn).toHaveAttribute('aria-valuenow', '-20')
    expect((await numbersShown(page)).at(-1)).toBe(29)

    // Out of sight and back: not again.
    const before = (await numbersShown(page)).length
    await page.setViewportSize({ width: 1440, height: 300 })
    await page.evaluate(() => { document.body.style.paddingBottom = '2000px'; window.scrollTo(0, 1500) })
    await expect(part.root).not.toBeInViewport()
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(part.root).toBeInViewport()
    expect(await framesWhileIdle(page)).toBe(0)
    expect(await numbersShown(page)).toHaveLength(before)
    assertNoErrors()
  })

  await test.step('Rich: a value changed twice in a row counts to the last one', async () => {
    const part = parts(page.locator('[data-bench-stage]'))
    await part.choose('100%')
    await part.choose('62%')
    await expect(part.bar).toHaveAttribute('aria-valuenow', '62')
    await expect(part.number).toHaveText('62%')
    await expect.poll(() => framesWhileIdle(page)).toBe(0)
    await expect(part.number).toHaveText('62%')
  })

  for (const [name, motion, reduced] of [['Calm', 'calm', 'no-preference'], ['Minimal', 'quiet', 'no-preference'], ['motion off', 'off', 'no-preference'], ['the system’s reduced motion', 'premium', 'reduce']] as const) {
    await test.step(`${name}: the figure is at its value from the first frame, and no frame is asked for after it`, async () => {
      await page.emulateMedia({ reducedMotion: reduced })
      const { part } = await openFigure(page, { motion })
      await expect(part.number).toHaveText('29%')
      expect(await framesWhileIdle(page)).toBe(0)
      expect(new Set(await numbersShown(page))).toEqual(new Set([29]))
    })
  }

  await test.step('reduced motion: a new value is there at once', async () => {
    const part = parts(page.locator('[data-bench-stage]'))
    await part.choose('100%')
    await expect(part.number).toHaveText('100%')
    expect(await numbersShown(page)).toEqual([29, 100])
  })
})

test('BodyProgress goes back to the outline when the graphics context is lost, and to the figure when it returns', async ({ page }) => {
  const { part, live, assertNoErrors } = await openFigure(page)
  test.skip(!live, NOT_DRAWN)
  const can = await part.figure.evaluate((node) => {
    const lose = (node as HTMLCanvasElement).getContext('webgl2')?.getExtension('WEBGL_lose_context') ?? null
    ;(window as unknown as { __lose: typeof lose }).__lose = lose
    return lose !== null
  })
  test.skip(!can, 'this browser has no WEBGL_lose_context')
  await part.turn.focus()
  await page.keyboard.press('Shift+ArrowRight')
  await page.evaluate(() => (window as unknown as { __lose: { loseContext(): void } }).__lose.loseContext())
  await expect(part.root).not.toHaveAttribute('data-live')
  await expect(part.still).toBeVisible()
  await expect(part.turn).toHaveCount(0)
  await expect(part.bar).toHaveAttribute('aria-valuenow', '29')
  // The value can change while the figure is away.
  await part.choose('62%')
  await expect(part.number).toHaveText('62%')
  await page.evaluate(() => (window as unknown as { __lose: { restoreContext(): void } }).__lose.restoreContext())
  await expect(part.root).toHaveAttribute('data-live', '')
  await expect(part.still).toBeHidden()
  // The figure stands as the outline did, and is drawn.
  await expect(part.turn).toHaveAttribute('aria-valuenow', '-20')
  expect((await drawn(part.glow)).pixels).toBeGreaterThan(500)
  await expect(part.number).toHaveText('62%')
  assertNoErrors()
})

test.describe('BodyProgress on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('a finger turns the figure across and scrolls the page down, and the mobile audit passes in light, dark and RTL', async ({ page, browserName }) => {
    const { stage, part, live, assertNoErrors } = await openFigure(page)

    await test.step('the number and the buttons under the figure answer to a tap', async () => {
      await part.root.getByRole('button', { name: 'Goal · 0' }).tap()
      await expect(part.root.getByRole('button', { name: 'Goal · 1' })).toBeVisible()
      for (const name of ['0%', '100%', '29%']) {
        await stage.getByRole('button', { name, exact: true }).tap()
        await expect(part.number).toHaveText(name)
        await expectNumberInPlace(part, name)
      }
    })

    await test.step('a finger across turns the figure, a finger down scrolls the page', async (step) => {
      step.skip(!live, NOT_DRAWN)
      expect(await part.turn.evaluate((el) => getComputedStyle(el).touchAction)).toBe('pan-y')
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      await touchSwipe(page, part.turn, 80)
      await expect.poll(() => turned(part.turn)).toBeGreaterThan(30)
      const after = await turned(part.turn)
      expect(await page.evaluate(() => window.scrollX)).toBe(0)

      // Room under the page to scroll, then a finger that goes up over the figure.
      await page.evaluate(() => { document.body.style.paddingBottom = '900px'; window.scrollTo(0, 0) })
      const at = await box(part.turn)
      const [x, y] = [at.x + at.width / 2, at.y + at.height * 0.8]
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
      for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 20, id: 1 }] })
      await page.waitForTimeout(160)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await cdp.detach()
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
      expect(await turned(part.turn)).toBe(after)
      await page.evaluate(() => { document.body.style.paddingBottom = ''; window.scrollTo(0, 0) })
    })

    for (const patch of [{ scheme: 'light', dir: 'ltr' }, { scheme: 'dark', dir: 'ltr' }, { scheme: 'light', dir: 'rtl' }, { scheme: 'dark', dir: 'rtl' }] as const) {
      await setBenchState(page, patch)
      await waitFrames(page, 2)
      await expectNoHorizontalOverflow(stage)
      await expectTouchTargets(part.root)
      await expectCleanAudit(page, { touch: true })
    }
    assertNoErrors()
  })
})
