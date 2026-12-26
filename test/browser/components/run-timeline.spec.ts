// Per-component Playwright E2E suite for `RunTimeline` (the spans on the measured scale, the present and what waits
// after it, the lines between steps, where the words go, the parts of a step, the details dialog, the tree keyboard,
// the scenes of a run, Italian words, RTL, live resizing and touch mobile).
import { expect, test, type Locator } from 'playwright/test'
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

type Box = { left: number; right: number; top: number; bottom: number }
type RowShape = { id: string; bar: Box; words: Box[]; track: Box; link: Box | null; arrow: Box | null; outline: boolean; status: string }

/** Every row with the boxes of its span, of the words in and beside it, of its lane on the scale and of its line. */
async function readRows(timeline: Locator): Promise<RowShape[]> {
  return timeline.locator('[data-slot="run-timeline-row"]').evaluateAll((rows) => {
    const box = (el: Element | null) => {
      if (!el) return null
      const rect = el.getBoundingClientRect()
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }
    }
    return rows.map((row) => {
      const bar = row.querySelector('[data-slot="run-timeline-bar"]')!
      return {
        id: row.getAttribute('aria-label') ?? '',
        bar: box(bar)!,
        words: [...row.querySelectorAll('[data-slot="run-timeline-label-text"]')].map((el) => box(el)!),
        track: box(row.querySelector('[data-slot="run-timeline-track"]'))!,
        link: box(row.querySelector('[data-slot="run-timeline-link"]')),
        arrow: box(row.querySelector('[data-slot="run-timeline-arrow"]')),
        outline: bar.hasAttribute('data-outline'),
        status: row.getAttribute('data-status') ?? '',
      }
    })
  })
}

/** What holds at every width: a span and the words beside it stay in their lane and never lie on each other. */
async function expectLanesInOrder(timeline: Locator) {
  const rows = await readRows(timeline)
  expect(rows.length).toBeGreaterThan(0)
  for (const row of rows) {
    expect(row.bar.left, `${row.id}: span starts in its lane`).toBeGreaterThanOrEqual(row.track.left - 1)
    expect(row.bar.right, `${row.id}: span ends in its lane`).toBeLessThanOrEqual(row.track.right + 1)
    for (const words of row.words) {
      expect(words.left, `${row.id}: words start in the lane`).toBeGreaterThanOrEqual(row.track.left - 1)
      expect(words.right, `${row.id}: words end in the lane`).toBeLessThanOrEqual(row.track.right + 1)
      const apart = words.right <= row.bar.left + 1 || words.left >= row.bar.right - 1
      expect(apart, `${row.id}: words beside the span, not on it`).toBe(true)
    }
  }
  return rows
}

test('RunTimeline scale, parts, details, keyboard, scenes, Italian, RTL and resizing', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'run-timeline')
  const telemetry = stage.getByTestId('run-timeline-telemetry')
  const timeline = stage.locator('[data-slot="run-timeline"]')
  const rows = timeline.getByRole('treeitem')
  const now = timeline.locator('[data-slot="run-timeline-now"]')
  const dialog = page.getByRole('dialog')

  await test.step('a run at work: the present, the spans before it and the outlines after it', async () => {
    await expect(timeline).toHaveAttribute('data-status', 'live')
    await expect(timeline).toHaveAttribute('data-wide', '')
    await expect(timeline.locator('[data-slot="run-timeline-head"]')).toContainText('Running')
    await expect(timeline.locator('[data-slot="run-timeline-summary"]')).toHaveText('Step 5 of 8 · Index calls')
    await expect(timeline.locator('[data-slot="run-timeline-total"]')).toHaveText('8m 42s')
    await expect(timeline.locator('[data-slot="run-timeline-end"]')).toHaveText('now')
    // Eight steps, and the three parts of the step at work, open from the start.
    await expect(rows).toHaveCount(11)
    await expect(rows.nth(4)).toHaveAttribute('aria-expanded', 'true')
    await expect(rows.nth(4)).toHaveAccessibleName('Index calls, Running, Start: 54s, Duration: 7m 48s, 90% of the time')
    await expect(rows.nth(3)).toHaveAccessibleName('Modules, Up to date')

    const shapes = await expectLanesInOrder(timeline)
    const line = (await now.boundingBox())!
    const present = line.x + line.width / 2
    const running = shapes.filter((row) => row.status === 'running')
    expect(running).toHaveLength(2)
    for (const row of running) expect(Math.abs(row.bar.right - present), `${row.id}: ends on the present`).toBeLessThanOrEqual(1.5)
    for (const row of shapes) {
      if (row.status === 'pending') {
        expect(row.outline).toBe(true)
        expect(row.bar.left, `${row.id}: waits after the present`).toBeGreaterThan(present)
      } else {
        expect(row.bar.right, `${row.id}: took its time before the present`).toBeLessThanOrEqual(present + 1.5)
        for (const words of row.words) expect(words.right, `${row.id}: words before the present`).toBeLessThanOrEqual(present + 1)
      }
    }
    // The spans follow each other from the start to the end of the scale.
    const steps = shapes.filter((row) => row.link !== null || row === shapes[shapes.length - 1])
    for (let i = 1; i < steps.length; i += 1) expect(steps[i]!.bar.left).toBeGreaterThanOrEqual(steps[i - 1]!.bar.left - 1)
  })

  await test.step('the line of a step comes down on the next step, across the rows of its parts', async () => {
    const stepRows = timeline.locator('[data-slot="run-timeline-row"][data-level="1"]')
    await expect(stepRows).toHaveCount(8)
    const landings = await stepRows.evaluateAll((list) =>
      list.slice(0, -1).map((row, index) => {
        const arrow = row.querySelector('[data-slot="run-timeline-arrow"]')!.getBoundingClientRect()
        const next = list[index + 1]!.querySelector('[data-slot="run-timeline-bar"]')!.getBoundingClientRect()
        return { tip: arrow.left + arrow.width / 2, foot: arrow.bottom, left: next.left, right: next.right, top: next.top }
      }),
    )
    expect(landings).toHaveLength(7)
    for (const landing of landings) {
      expect(landing.tip).toBeGreaterThanOrEqual(landing.left - 1)
      expect(landing.tip).toBeLessThanOrEqual(landing.right + 1)
      expect(Math.abs(landing.top - landing.foot)).toBeLessThanOrEqual(4)
    }
    await expect(timeline.locator('[data-slot="run-timeline-link"][data-quiet]')).toHaveCount(5)
  })

  await test.step('a step opens into its parts and a span without parts opens its details', async () => {
    await rows.filter({ hasText: 'Read code' }).click()
    await expect(telemetry).toContainText('expanded:index,read')
    await expect(rows).toHaveCount(14)
    await expectLanesInOrder(timeline)
    await rows.filter({ hasText: 'Read code' }).click()
    await expect(telemetry).toContainText('expanded:index open:none changes:2')
    await expect(rows).toHaveCount(11)

    const python = rows.filter({ hasText: /^python/ })
    await python.click()
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'python' })).toBeVisible()
    await expect(dialog).toContainText('Done')
    await expect(dialog).toContainText('Start')
    await expect(dialog).toContainText('1m 12s')
    await expect(dialog).toContainText('4m 05s')
    await expect(dialog).toContainText('scip-python 0.6.8')
    // The page behind an open dialog is out of the accessibility tree: read the row itself.
    await expect(timeline.locator('[data-slot="run-timeline-row"][aria-selected="true"]')).toHaveCount(1)
    await expect(telemetry).toContainText('open:index-python')
    await escapeLayer(page, dialog)
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('open:none')
  })

  await test.step('the tree is walked with the arrows and a row is opened with Enter', async () => {
    await rows.first().focus()
    await page.keyboard.press('ArrowDown')
    await expect(rows.nth(1)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(rows.nth(1)).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('ArrowRight')
    await expect(rows.nth(2)).toBeFocused()
    await expect(rows.nth(2)).toHaveAttribute('aria-level', '2')
    await page.keyboard.press('ArrowLeft')
    await expect(rows.nth(1)).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(rows.nth(1)).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('End')
    await expect(rows.last()).toBeFocused()
    await page.keyboard.press('Home')
    await expect(rows.first()).toBeFocused()
    await expect(rows.first()).toHaveAttribute('tabindex', '0')
    await expect(rows.nth(1)).toHaveAttribute('tabindex', '-1')
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('heading', { name: 'Fetch sources' })).toBeVisible()
    await expect(dialog).toContainText('1,284 files')
    await escapeLayer(page, dialog)
    await expect(dialog).toBeHidden()
    await expect(rows.first()).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press(' ')
    await expect(rows.nth(1)).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press(' ')
    await expect(rows.nth(1)).toHaveAttribute('aria-expanded', 'false')
  })

  await test.step('a finished run names its end, marks where the time went and keeps the error of a part', async () => {
    await stage.getByRole('button', { name: 'Done', exact: true }).click()
    await expect(timeline).toHaveAttribute('data-status', 'partial')
    await expect(timeline.locator('[data-slot="run-timeline-head"]')).toContainText('Completed in part')
    await expect(timeline.locator('[data-slot="run-timeline-summary"]')).toHaveText('92% of the time in Index calls and Run tests')
    await expect(timeline.locator('[data-slot="run-timeline-end"]')).toHaveText('27m 52s')
    await expect(timeline.locator('[data-slot="run-timeline-bar"][data-heavy]')).toHaveCount(2)
    await expect(timeline.locator('[data-slot="run-timeline-foot"]')).toContainText('Not run')
    await expect(rows).toHaveCount(8)
    const shapes = await expectLanesInOrder(timeline)
    const line = (await now.boundingBox())!
    expect(Math.abs(shapes[shapes.length - 1]!.bar.right - (line.x + line.width / 2))).toBeLessThanOrEqual(1.5)
    // No name of a moment lies on the name of the end.
    const names = await timeline.locator('[data-slot="run-timeline-tick"], [data-slot="run-timeline-end"]').evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect()).map((rect) => ({ left: rect.left, right: rect.right })).sort((a, b) => a.left - b.left),
    )
    for (let i = 1; i < names.length; i += 1) expect(names[i]!.left).toBeGreaterThanOrEqual(names[i - 1]!.right)

    await rows.filter({ hasText: 'Run tests' }).click()
    await rows.filter({ hasText: 'python tests' }).click()
    await expect(dialog).toContainText('Failed')
    await expect(dialog).toContainText('sqlalchemy==1.4.54 has no usable wheel.')
    await escapeLayer(page, dialog)
    await expect(dialog).toBeHidden()
  })

  await test.step('a failed run and one not started say so', async () => {
    await stage.getByRole('button', { name: 'Failed', exact: true }).click()
    await expect(timeline).toHaveAttribute('data-status', 'failed')
    await expect(timeline.locator('[data-slot="run-timeline-head"]')).toContainText('Failed')
    await expect(timeline.locator('[data-slot="run-timeline-bar"][data-status="failed"]')).toHaveCount(1)
    await expect(timeline.locator('[data-slot="run-timeline-bar"][data-outline]')).toHaveCount(2)
    await expectLanesInOrder(timeline)

    await stage.getByRole('button', { name: 'Idle', exact: true }).click()
    await expect(timeline).toHaveAttribute('data-status', 'idle')
    await expect(timeline.locator('[data-slot="run-timeline-head"]')).toContainText('Not started')
    await expect(now).toHaveCount(0)
    await expect(timeline.locator('[data-slot="run-timeline-total"]')).toHaveCount(0)
    await expect(timeline.locator('[data-slot="run-timeline-foot"]')).toContainText('To do')
    await expectLanesInOrder(timeline)
  })

  await test.step('Italian words and figures', async () => {
    await stage.getByRole('button', { name: 'Live', exact: true }).click()
    await stage.getByRole('button', { name: 'Italiano', exact: true }).click()
    await expect(timeline.locator('[data-slot="run-timeline-head"]')).toContainText('In corso')
    await expect(timeline.locator('[data-slot="run-timeline-summary"]')).toHaveText('Passo 5 di 8 · Index calls')
    await expect(timeline.locator('[data-slot="run-timeline-end"]')).toHaveText('ora')
    await expect(timeline.locator('[data-slot="run-timeline-foot"]')).toContainText('Da fare')
    await expect(rows.nth(5)).toHaveAccessibleName(/^stylesheet, Completato, Inizio: 54s, Durata: 18s/)
    await stage.getByRole('button', { name: 'English', exact: true }).click()
    await expect(timeline.locator('[data-slot="run-timeline-end"]')).toHaveText('now')
  })

  await test.step('a narrow part keeps the mark of a lane and writes the name in the span or beside it', async () => {
    await setStageWidth(page, 360)
    await expect(timeline).not.toHaveAttribute('data-wide', '')
    await expect(timeline.locator('[data-slot="run-timeline-axis-head"]')).toHaveText('')
    await expect(timeline.locator('[data-slot="run-timeline-bar"][data-status="running"][data-level="1"]')).toContainText('Index calls')
    await expect(timeline.locator('[data-slot="run-timeline-label"]').first()).toContainText('Fetch sources')
    await expectLanesInOrder(timeline)
    await expectNoHorizontalOverflow(stage)
    await setStageWidth(page, null)
    await expect(timeline).toHaveAttribute('data-wide', '')
  })

  await test.step('RTL mirrors the scale and a live sweep keeps the state', async () => {
    const scale = timeline.locator('[data-slot="run-timeline-scale"]')
    const first = timeline.locator('[data-slot="run-timeline-bar"]').first()
    const ltrScale = (await scale.boundingBox())!
    const ltrFirst = (await first.boundingBox())!
    expect(Math.abs(ltrFirst.x - ltrScale.x)).toBeLessThanOrEqual(1)

    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    const rtlScale = (await scale.boundingBox())!
    const rtlFirst = (await first.boundingBox())!
    expect(Math.abs(rtlFirst.x + rtlFirst.width - (rtlScale.x + rtlScale.width))).toBeLessThanOrEqual(1)
    const line = (await now.boundingBox())!
    const pending = (await timeline.locator('[data-slot="run-timeline-bar"][data-status="pending"]').first().boundingBox())!
    expect(pending.x + pending.width).toBeLessThan(line.x)
    await expectLanesInOrder(timeline)
    await rows.first().focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowLeft')
    await expect(rows.nth(1)).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('ArrowRight')
    await expect(rows.nth(1)).toHaveAttribute('aria-expanded', 'false')
    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('scene:live')
        await expect(rows).toHaveCount(11)
        await expectLanesInOrder(timeline)
      },
    })
  })

  assertNoErrors()
})

test('RunTimeline keeps its spans and the present in forced colours', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'run-timeline')
  const timeline = stage.locator('[data-slot="run-timeline"]')
  const now = timeline.locator('[data-slot="run-timeline-now"]')
  const accent = await now.evaluate((line) => getComputedStyle(line).backgroundColor)
  await page.emulateMedia({ forcedColors: 'active' })
  // The line takes the system's highlight in place of the accent, and still stands out from the ground it is on.
  // WebKit has no `forced-color-adjust` to read, so the colours are what is compared.
  const ground = await timeline.evaluate((root) => getComputedStyle(root).backgroundColor)
  await expect(now).not.toHaveCSS('background-color', accent)
  await expect(now).not.toHaveCSS('background-color', ground)
  await expect(now).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  const bar = timeline.locator('[data-slot="run-timeline-bar"]').first()
  await expect(bar).toHaveCSS('border-top-style', 'solid')
  await expect(bar).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
  assertNoErrors()
})

test.describe('RunTimeline on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap opens parts and details, rows are 44px and the audit passes in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'run-timeline')
    const telemetry = stage.getByTestId('run-timeline-telemetry')
    const timeline = stage.locator('[data-slot="run-timeline"]')
    const rows = timeline.getByRole('treeitem')
    const dialog = page.getByRole('dialog')

    await expect(timeline).not.toHaveAttribute('data-wide', '')
    await expect(rows).toHaveCount(11)
    const heights = await rows.evaluateAll((list) => list.map((row) => row.getBoundingClientRect().height))
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(44)

    await rows.nth(1).tap()
    await expect(telemetry).toContainText('expanded:index,read')
    await expect(rows).toHaveCount(14)
    await expectLanesInOrder(timeline)
    await rows.nth(1).tap()
    await expect(rows).toHaveCount(11)

    await rows.first().tap()
    await expect(dialog.getByRole('heading', { name: 'Fetch sources' })).toBeVisible()
    await escapeLayer(page, dialog)
    await expect(dialog).toBeHidden()

    await expectLanesInOrder(timeline)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectLanesInOrder(timeline)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
