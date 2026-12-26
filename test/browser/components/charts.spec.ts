// Per-component Playwright E2E suite for Sigrid's charting & diagram components:
// `LineChart`, `BarChart`, `ComboChart`, `PieChart`, `RadialGauge`, `Sparkline`, `Treemap`, `FileMap`,
// `Heatmap` (including RTL tooltip & keyboard positioning) and `MermaidDiagram`, across desktop resizing,
// light/dark/RTL audits and mobile touch targets.
import { expect, test, type Locator } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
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
 * Verifies 44px touch targets on coarse-pointer viewports for every enabled Sigrid button and
 * selectable Heatmap day cell (data-proportional Treemap tiles are exempt via `OWN_PARTS['treemap-tile'].small`).
 */
async function expectChartButtonTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const controls = node.querySelectorAll<HTMLElement>(
      'button[data-slot="button"]:not(:disabled), button[data-slot="heatmap-cell"]:not(:disabled), button[data-slot="chart-legend-item"]:not(:disabled)',
    )
    for (const el of controls) {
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
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        issues.push(
          `${el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName} (${Math.round(hitW)}x${Math.round(hitH)})`,
        )
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Buttons or heatmap cells smaller than ${minPx}px touch target`).toEqual([])
}

/** Verifies every chart SVG, sparkline, treemap/filemap, heatmap and mermaid SVG stays non-zero and within stage bounds. */
async function expectAllPlotsFitStage(stage: Locator): Promise<void> {
  await expect
    .poll(async () =>
      stage.evaluate((root) => {
        const stageBox = root.getBoundingClientRect()
        const issues: string[] = []
        const targets = root.querySelectorAll<Element>(
          'figure[data-slot="chart"] svg.recharts-surface, svg[data-slot="sparkline"], [data-slot="treemap-map"], [data-slot="heatmap"], [data-slot="mermaid-diagram-drawing"] svg',
        )
        if (targets.length === 0) return ['no plots found']
        for (const el of targets) {
          const rect = el.getBoundingClientRect()
          const label =
            el.closest('figure')?.getAttribute('aria-label') ??
            el.getAttribute('aria-label') ??
            el.getAttribute('data-slot') ??
            el.tagName
          if (rect.width <= 0 || rect.height <= 0) {
            issues.push(`${label}: zero box (${Math.round(rect.width)}x${Math.round(rect.height)})`)
          } else if (rect.left < stageBox.left - 1.5 || rect.right > stageBox.right + 1.5) {
            issues.push(
              `${label}: horizontal spill (${Math.round(rect.left)}..${Math.round(rect.right)} vs ${Math.round(stageBox.left)}..${Math.round(stageBox.right)})`,
            )
          }
        }
        return issues
      }),
    )
    .toEqual([])
}

async function readPlotWidth(figure: Locator, innerSelector: string): Promise<number> {
  const box = await requireBox(figure.locator(innerSelector).first())
  return box.width
}

test('Charts, Sparkline, Treemap, FileMap, Heatmap and MermaidDiagram behavior, RTL, resizing and adaptivity', async ({
  page,
}) => {
  const { stage, assertNoErrors } = await openBench(page, 'charts')
  const telemetry = stage.getByTestId('charts-telemetry')

  const lineFigure = stage.getByRole('figure', { name: 'Monthly revenue trend' })
  const barFigure = stage.getByRole('figure', { name: 'Quarterly channel sales' })
  const comboFigure = stage.getByRole('figure', { name: 'Revenue and occupancy' })
  const pieFigure = stage.getByRole('figure', { name: 'June revenue split' })
  const gaugeFigure = stage.getByRole('figure', { name: 'Quarterly goal completion' })
  const treemapFigure = stage.getByRole('figure', { name: 'Files by language' })
  const filemapFigure = stage.getByRole('figure', { name: 'Repository files' })
  const heatmapFigure = stage.getByRole('figure', { name: 'Commit activity' })
  const mermaidSection = stage.getByTestId('mermaid-section')

  await test.step('LineChart renders multi-series dashed forecast, reference line & band, hover/keyboard tooltip and series toggle', async () => {
    const lineApp = lineFigure.getByRole('application', { name: 'Monthly revenue trend' })
    await expect(lineApp).toBeVisible()

    // Compact formatAxis ticks and reference markers (Recharts 3 renders tick text in SVG outside `.recharts-yAxis` line group).
    await expect.poll(() => lineFigure.locator('svg').first().textContent()).toMatch(/€\d+k/)
    const ticks = lineFigure.locator('.recharts-yAxis-tick-labels text')
    await expect.poll(() => ticks.evaluateAll(nodes => {
      const rects = nodes.map(node => node.getBoundingClientRect()).sort((a, b) => a.top - b.top)
      return rects.length > 1 && rects.every((rect, i) => i === 0 || rect.top >= rects[i - 1]!.bottom)
    })).toBe(true)
    await expect(lineFigure.locator('[data-slot="chart-line-label"]')).toHaveText('Target €16k')
    await expect(lineFigure.locator('[data-slot="chart-band-label"]')).toHaveText('Plan band')
    await expect(lineFigure.locator('.recharts-reference-area')).toHaveCount(1)
    expect(await lineFigure.locator('.recharts-reference-line').count()).toBeGreaterThanOrEqual(2)

    // Two distinct series curves: solid actual + dashed forecast ("6 4").
    const curves = lineFigure.locator('.recharts-line-curve')
    await expect(curves).toHaveCount(2)
    const curveMeta = await curves.evaluateAll((paths) =>
      paths.map((path) => ({
        stroke: getComputedStyle(path).stroke,
        dash: path.getAttribute('stroke-dasharray'),
      })),
    )
    expect(new Set(curveMeta.map((c) => c.stroke)).size).toBe(2)
    expect(curveMeta[0]?.dash).toBeNull()
    expect(curveMeta[1]?.dash).toBe('6 4')

    // Legend lists both series with a dashed marker on Forecast.
    const legendItems = lineFigure.locator('[data-slot="chart-legend"] li')
    await expect(legendItems).toHaveText(['Actual revenue', 'Forecast'])
    await expect(legendItems.nth(0).locator('[data-marker-dashed]')).toHaveCount(0)
    await expect(legendItems.nth(1).locator('[data-marker-dashed]')).toHaveCount(1)

    // Pointer hover inside the cartesian plot shows the formatted tooltip (`formatValue`).
    await lineFigure.scrollIntoViewIfNeeded()
    const gridBox = await requireBox(lineFigure.locator('.recharts-cartesian-grid'))
    await page.mouse.move(gridBox.x + gridBox.width * 0.4, gridBox.y + gridBox.height * 0.5)
    const tooltip = lineFigure.locator('[data-slot="chart-tooltip"]')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toContainText('Actual revenue')
    await expect(tooltip).toContainText('Forecast')
    await expect(tooltip).toContainText(/€[\d,]+\.\d{2}/)
    await page.mouse.move(0, 0)
    await expect(tooltip).toBeHidden()

    // Keyboard focus + ArrowRight opens tooltip; Escape dismisses it while keeping focus on the plot.
    await lineApp.focus()
    await lineApp.press('ArrowRight')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toContainText(/Actual revenue.*€[\d,]+\.\d{2}/)
    await lineApp.press('Escape')
    await expect(tooltip).toBeHidden()
    await expect(lineApp).toBeFocused()

    // Series toggle updates curves, legend and telemetry cleanly, then restores forecast.
    const forecastBtn = stage.getByRole('button', { name: 'Forecast series', exact: true })
    await expect(forecastBtn).toHaveAttribute('aria-pressed', 'true')
    await forecastBtn.click()
    await expect(forecastBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('forecast:off')
    await expect(curves).toHaveCount(1)
    await expect(legendItems).toHaveText(['Actual revenue'])

    await forecastBtn.click()
    await expect(forecastBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('forecast:on')
    await expect(curves).toHaveCount(2)
    await expect(legendItems).toHaveText(['Actual revenue', 'Forecast'])
  })

  await test.step('BarChart supports grouped and stacked layouts with hover/click datum tooltip and telemetry', async () => {
    const barApp = barFigure.getByRole('application', { name: 'Quarterly channel sales' })
    const barLayers = barFigure.locator('.recharts-bar')
    const tooltip = barFigure.locator('[data-slot="chart-tooltip"]')
    const stackBtn = stage.getByRole('button', { name: 'Stacked bars', exact: true })

    await expect(barApp).toBeVisible()
    await expect.poll(() => barFigure.locator('svg').first().textContent()).toMatch(/€\d+k/)
    await expect(barFigure.locator('[data-slot="chart-legend"] li')).toHaveText(['Direct sales', 'Partners'])
    await expect(barLayers).toHaveCount(2)
    await expect(barFigure.locator('.recharts-bar-rectangle')).toHaveCount(8)

    // Grouped bars sit side by side in Q1.
    const q1Series0 = barLayers.nth(0).locator('.recharts-bar-rectangle').first()
    const q1Series1 = barLayers.nth(1).locator('.recharts-bar-rectangle').first()
    const grouped0 = await requireBox(q1Series0)
    const grouped1 = await requireBox(q1Series1)
    expect(Math.abs(grouped1.x - grouped0.x)).toBeGreaterThan(4)

    // Hovering a Q1 bar displays the datum tooltip with both formatted series values.
    await barFigure.scrollIntoViewIfNeeded()
    const q1Box = await requireBox(q1Series0)
    await page.mouse.move(q1Box.x + q1Box.width / 2, q1Box.y + q1Box.height / 2)
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toContainText('Q1')
    await expect(tooltip).toContainText('Direct sales')
    await expect(tooltip).toContainText('€8,400.00')
    await expect(tooltip).toContainText('Partners')
    await expect(tooltip).toContainText('€4,200.00')
    await page.mouse.move(0, 0)
    await expect(tooltip).toBeHidden()

    // Legend button isolates Direct sales (`aria-pressed="true"`) and clicking again clears isolation.
    const directLegendBtn = barFigure.locator('button[data-slot="chart-legend-item"]').first()
    await expect(directLegendBtn).toHaveAttribute('aria-pressed', 'false')
    await directLegendBtn.click()
    await expect(directLegendBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('barSel:direct')
    await directLegendBtn.click()
    await expect(directLegendBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('barSel:none')

    // Switching to stacked bars updates telemetry and stacks series 1 vertically above series 0.
    await expect(stackBtn).toHaveAttribute('aria-pressed', 'false')
    await stackBtn.click()
    await expect(stackBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('bars:stacked')

    const stacked0 = await requireBox(q1Series0)
    const stacked1 = await requireBox(q1Series1)
    expect(Math.abs(stacked1.x - stacked0.x)).toBeLessThanOrEqual(2)
    expect(stacked1.y).toBeLessThan(stacked0.y)

    // Switching to 100%-percent stack normalizes axis ticks to 0%..100%.
    const percentBtn = stage.getByRole('button', { name: 'Percent stack', exact: true })
    await percentBtn.click()
    await expect(telemetry).toContainText('bars:percent')
    await expect.poll(() => barFigure.locator('svg').first().textContent()).toContain('100%')
    await stackBtn.click()
    await expect(telemetry).toContainText('bars:stacked')

    // Keyboard navigation still opens formatted tooltip in stacked mode.
    await barApp.focus()
    await barApp.press('ArrowRight')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toContainText(/€[\d,]+\.\d{2}/)
    await barApp.press('Escape')
    await expect(tooltip).toBeHidden()
  })

  await test.step('ComboChart combines bars and end-axis line with dual value axes and mixed-unit tooltip', async () => {
    const comboApp = comboFigure.getByRole('application', { name: 'Revenue and occupancy' })
    const yAxes = comboFigure.locator('.recharts-yAxis')
    const tooltip = comboFigure.locator('[data-slot="chart-tooltip"]')

    await expect(comboApp).toBeVisible()
    await expect(comboFigure.locator('.recharts-bar-rectangle')).toHaveCount(12)
    await expect(comboFigure.locator('.recharts-line-curve')).toHaveCount(1)
    await expect(comboFigure.locator('[data-slot="chart-legend"] li')).toHaveText([
      'Revenue',
      'Costs',
      'Occupancy',
    ])

    // Two distinct Y axes: start axis in euros (left) and end axis in percent (right).
    await expect(yAxes).toHaveCount(2)
    await expect.poll(() => comboFigure.locator('svg').first().textContent()).toMatch(/€\d+k/)
    await expect.poll(() => comboFigure.locator('svg').first().textContent()).toMatch(/\d+%/)
    const leftAxisBox = await requireBox(comboFigure.locator('svg text').filter({ hasText: /^€\d+k$/ }).first())
    const rightAxisBox = await requireBox(comboFigure.locator('svg text').filter({ hasText: /^100%$/ }).first())
    expect(rightAxisBox.x).toBeGreaterThan(leftAxisBox.x)
    await expect(comboFigure.locator('[data-slot="chart-line-label"]')).toHaveText('Target 65%')

    // Tooltip formats euro series and percent series independently.
    await comboApp.focus()
    await comboApp.press('ArrowRight')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toContainText('Revenue')
    await expect(tooltip).toContainText(/€[\d,]+\.\d{2}/)
    await expect(tooltip).toContainText('Occupancy')
    await expect(tooltip).toContainText(/\d+%/)
    await comboApp.press('Escape')
    await expect(tooltip).toBeHidden()
  })

  await test.step('PieChart donut and RadialGauge render center KPIs, hover tooltip and live value updates', async () => {
    // PieChart donut slices, center KPI, legend and hover tooltip.
    await expect(pieFigure.locator('.recharts-pie-sector')).toHaveCount(3)
    const pieCenter = pieFigure.locator('[data-slot="chart-center"]')
    await expect(pieCenter).toContainText('€16k')
    await expect(pieCenter).toContainText('Total')
    await expect(pieFigure.locator('[data-slot="chart-legend"] li')).toHaveText([
      'Direct',
      'Subscriptions',
      'Partners',
    ])

    // The ring takes the height it is given: in a wide frame its legend stands beside it, in a narrow one under it.
    const ringIn = async (width: number) => {
      await pieFigure.evaluate((el, px) => { el.style.width = `${px}px` }, width)
      await waitFrames(page, 3)
      return pieFigure.evaluate((el) => {
        const slices = [...el.querySelectorAll('.recharts-pie-sector')].map((slice) => slice.getBoundingClientRect())
        const bottom = Math.max(...slices.map((box) => box.bottom))
        const legend = el.querySelector('[data-slot="chart-legend"]')!.getBoundingClientRect()
        const plot = el.querySelector('.recharts-surface')!.getBoundingClientRect()
        return { fills: (bottom - Math.min(...slices.map((box) => box.top))) / plot.height, plot: plot.height, beside: legend.left >= Math.max(...slices.map((box) => box.right)), under: legend.top >= bottom }
      })
    }
    expect(await ringIn(600)).toMatchObject({ plot: 220, beside: true, under: false })
    const narrow = await ringIn(320)
    expect(narrow).toMatchObject({ beside: false, under: true })
    expect(narrow.fills).toBeGreaterThan(0.9)
    await pieFigure.evaluate((el) => { el.style.width = '' })

    await pieFigure.scrollIntoViewIfNeeded()
    const firstSlice = pieFigure.locator('.recharts-pie-sector path').first()
    const hitPoint = await firstSlice.evaluate((el) => {
      const path = el as SVGPathElement
      const svg = path.ownerSVGElement!
      const ctm = path.getScreenCTM()!
      const bbox = path.getBBox()
      const pt = svg.createSVGPoint()
      const inside: { x: number; y: number }[] = []
      const outside: { x: number; y: number }[] = []
      for (let fy = 0; fy <= 1; fy += 0.05) {
        for (let fx = 0; fx <= 1; fx += 0.05) {
          pt.x = bbox.x + bbox.width * fx
          pt.y = bbox.y + bbox.height * fy
          const screen = pt.matrixTransform(ctm)
          ;(path.isPointInFill(pt) ? inside : outside).push({ x: screen.x, y: screen.y })
        }
      }
      // The point of the slice farthest from its edges: WebKit moves the mouse in whole pixels, which can take a point
      // on the edge out of the slice.
      const room = (at: { x: number; y: number }) => Math.min(...outside.map((edge) => Math.hypot(at.x - edge.x, at.y - edge.y)))
      return inside.reduce((best, at) => (room(at) > room(best) ? at : best))
    })
    await page.mouse.move(hitPoint.x, hitPoint.y)
    const pieTooltip = pieFigure.locator('[data-slot="chart-tooltip"]')
    await expect(pieTooltip).toBeVisible()
    await expect(pieTooltip).toContainText('Direct')
    await expect(pieTooltip).toContainText('€6,400.00')
    await page.mouse.move(0, 0)
    await expect(pieTooltip).toBeHidden()

    // Interactive slice isolation via legend button toggles `pieSel` and `aria-pressed`.
    const pieLegendBtn = pieFigure.locator('button[data-slot="chart-legend-item"]').first()
    await pieLegendBtn.click()
    await expect(pieLegendBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('pieSel:Direct')
    await pieLegendBtn.click()
    await expect(telemetry).toContainText('pieSel:none')

    // RadialGauge initial state (60%) with arc ticks, needle rotation and center label.
    const gaugeCenter = gaugeFigure.locator('[data-slot="chart-center"]')
    const needle = gaugeFigure.locator('[data-slot="gauge-scale"] path').last()
    const sector = gaugeFigure.locator('.recharts-radial-bar-sector').first()
    await expect(gaugeCenter).toContainText('60%')
    await expect(gaugeCenter).toContainText('Goal')
    await expect(needle).toHaveAttribute('transform', 'rotate(27 50 50)')
    const initialPath = await sector.getAttribute('d')
    expect(initialPath).toBeTruthy()

    // Interactive step button updates center figure, needle angle, arc geometry and telemetry live.
    const stepBtn = stage.getByRole('button', { name: 'Step gauge +10%', exact: true })
    const resetBtn = stage.getByRole('button', { name: 'Reset gauge', exact: true })
    await stepBtn.click()
    await stepBtn.click()
    await expect(telemetry).toContainText('gauge:80%')
    await expect(gaugeCenter).toContainText('80%')
    await expect(needle).toHaveAttribute('transform', 'rotate(81 50 50)')
    expect(await sector.getAttribute('d')).not.toBe(initialPath)

    // Reset and step once to 70% for responsive sweep state persistence checks.
    await resetBtn.click()
    await expect(telemetry).toContainText('gauge:60%')
    await expect(needle).toHaveAttribute('transform', 'rotate(27 50 50)')
    await stepBtn.click()
    await expect(telemetry).toContainText('gauge:70%')
    await expect(gaugeCenter).toContainText('70%')
    await expect(needle).toHaveAttribute('transform', 'rotate(54 50 50)')
  })

  await test.step('Sparkline renders compact SVGs across all 4 tones with area, end dot and accessible labels', async () => {
    const orders = stage.getByRole('img', { name: 'Orders trend from 12 to 28' })
    const uptime = stage.getByRole('img', { name: 'Uptime trend from 94 to 99' })
    const errors = stage.getByRole('img', { name: 'Error rate trend from 2 to 9' })
    const backlog = stage.getByRole('img', { name: 'Backlog trend from 22 to 12' })

    for (const spark of [orders, uptime, errors, backlog]) {
      await expect(spark).toHaveAttribute('data-slot', 'sparkline')
      const box = await requireBox(spark)
      expect(box.width).toBeGreaterThan(40)
      expect(box.height).toBeGreaterThanOrEqual(16)
    }

    await expect(orders.locator('path')).toHaveCount(2)
    await expect(orders.locator('[data-slot="sparkline-dot"]')).toHaveCount(1)
    await expect(uptime.locator('path')).toHaveCount(3)
    await expect(uptime.locator('[data-slot="sparkline-dot"]')).toHaveCount(1)
    await expect(errors.locator('path')).toHaveCount(2)
    await expect(errors.locator('[data-slot="sparkline-dot"]')).toHaveCount(0)
    await expect(backlog.locator('path')).toHaveCount(1)
    await expect(backlog.locator('[data-slot="sparkline-dot"]')).toHaveCount(0)

    const toneColors = await Promise.all(
      [orders, uptime, errors, backlog].map((el) => el.evaluate((node) => getComputedStyle(node).color)),
    )
    expect(new Set(toneColors).size).toBeGreaterThanOrEqual(3)
  })

  await test.step('Treemap and FileMap render proportional tiles, Other aggregation, folder frames and selection telemetry', async () => {
    // Treemap: 5 interactive tiles + 1 neutral Other tile.
    await expect(treemapFigure.locator('[data-slot="treemap-tile"]')).toHaveCount(6)
    await expect(treemapFigure.locator('[data-slot="treemap-tile"][data-other]')).toHaveCount(1)

    const tsBtn = treemapFigure.getByRole('button', { name: /TypeScript/ })
    const pyBtn = treemapFigure.getByRole('button', { name: /Python/ })
    const rsBtn = treemapFigure.getByRole('button', { name: /Rust/ })
    const tsBox = await requireBox(tsBtn)
    const pyBox = await requireBox(pyBtn)
    const rsBox = await requireBox(rsBtn)
    expect(tsBox.width * tsBox.height).toBeGreaterThan(pyBox.width * pyBox.height)
    expect(pyBox.width * pyBox.height).toBeGreaterThan(rsBox.width * rsBox.height)

    // The line that says the part under the pointer keeps its room while it is empty.
    const detailHeight = (figure: Locator) => figure.locator('[data-slot="treemap-detail"]').evaluate((el) => {
      const [text, filled] = [el.textContent, el.getBoundingClientRect().height]
      el.textContent = ''
      const empty = el.getBoundingClientRect().height
      el.textContent = text
      return { filled, empty }
    })
    const detail = await detailHeight(treemapFigure)
    expect(detail.empty).toBeCloseTo(detail.filled, 0)

    // Pointer click selects Python; keyboard Enter selects Rust.
    await expect(tsBtn).toHaveAttribute('aria-pressed', 'true')
    await pyBtn.click()
    await expect(pyBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(tsBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('treemap:py')
    await expect(treemapFigure.locator('[data-slot="treemap-detail"]')).toContainText('Python')
    await expect(treemapFigure.locator('[data-slot="treemap-detail"]')).toContainText('270 files')

    await rsBtn.focus()
    await page.keyboard.press('Enter')
    await expect(rsBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('treemap:rs')
    await expect(treemapFigure.locator('[data-slot="treemap-detail"]')).toContainText('Rust')

    // FileMap: 3 folder frames and 7 file tiles; clicking updates selected file path.
    await expect(filemapFigure.locator('[data-slot="treemap-frame"]')).toHaveCount(3)
    await expect(filemapFigure.locator('[data-slot="treemap-tile"]')).toHaveCount(7)
    const guideBtn = filemapFigure.getByRole('button', { name: /docs\/guide\.md/ })
    await guideBtn.click()
    await expect(guideBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('filemap:docs/guide.md')
    await expect(filemapFigure.locator('[data-slot="treemap-detail"]')).toContainText('docs/guide.md')
    await expect(filemapFigure.locator('[data-slot="treemap-detail"]')).toContainText('240 lines')
  })

  await test.step('FileMap draws a neutral kind, and actors at work: discs on their files, changes, a still conflict, legend toggles, polite news and gated motion', async () => {
    // A kind the app names `neutral` has no tint, and its tile still answers the pointer (never a transparent fill).
    const guideBtn = filemapFigure.getByRole('button', { name: /docs\/guide\.md/ })
    await guideBtn.hover()
    expect(await guideBtn.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
    await page.mouse.move(0, 0)

    const agentFigure = stage.getByRole('figure', { name: 'Agents at work' })
    const next = stage.getByRole('button', { name: 'Next agent step' })
    const tile = (path: string) => agentFigure.locator('[data-slot="treemap-tile"]').filter({ hasText: path })
    const marks = agentFigure.locator('[data-slot="treemap-actor-mark"]')
    const news = agentFigure.locator('[data-slot="treemap-news"]')
    // The centre of a disc lies on the tile of the file its actor is at.
    const expectMarkOn = async (mark: Locator, path: string) => {
      await expect.poll(async () => {
        const [disc, box] = [await requireBox(mark), await requireBox(tile(path))]
        const [x, y] = [disc.x + disc.width / 2, disc.y + disc.height / 2]
        return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height
      }).toBe(true)
    }

    // Step 0: one edits, one reads. A full disc and a ring, a dashed edge on the file read, no change yet, no news.
    await expect(marks).toHaveCount(2)
    await expectMarkOn(marks.and(agentFigure.locator('[data-action="edit"]')), 'src/app/main.ts')
    await expectMarkOn(marks.and(agentFigure.locator('[data-action="read"]')), 'src/ui/chart.tsx')
    await expect(tile('src/ui/chart.tsx').locator('[data-slot="treemap-reading"]')).toHaveCount(1)
    await expect(tile('src/app/main.ts')).toContainText('Auth agent editing')
    await expect(tile('src/ui/chart.tsx')).toContainText('UI agent reading')
    await expect(agentFigure.locator('[data-slot="treemap-changes"]')).toHaveCount(0)
    await expect(news).toHaveText('')
    // The tint is the editor's: the file edited is tinted, the others neutral.
    const fill = (path: string) => tile(path).locator('> div').evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(await fill('src/app/main.ts')).not.toBe(await fill('docs/api.md'))
    expect(await fill('docs/guide.md')).toBe(await fill('docs/api.md'))

    // Step 1: both go on. The file left keeps the tint and says its change; the move is said politely, once.
    await next.click()
    await expect(telemetry).toContainText('agents:1')
    await expectMarkOn(marks.first(), 'src/app/router.ts')
    await expect(tile('src/app/main.ts').locator('[data-slot="treemap-changes"]')).toHaveText('+64 \u221212')
    await expect(tile('src/app/main.ts')).toContainText('+64 \u221212')
    expect(await fill('src/app/main.ts')).not.toBe(await fill('docs/api.md'))
    await expect(news).toContainText('Auth agent editing: src/app/router.ts')
    await expect(news).toContainText('UI agent editing: src/ui/chart.tsx')
    await expect(news).toHaveAttribute('aria-live', 'polite')
    // An actor at a file the map does not hold has no disc, and no move is said of it.
    await expect(marks).toHaveCount(2)
    await expect(news).not.toContainText('Docs agent')
    await expect(agentFigure.locator('[data-slot="treemap-reading"]')).toHaveCount(0)

    // Step 2: two editors on one file are a conflict: a warning tile that says so and never blinks, both discs on it.
    await next.click()
    await expect(agentFigure.locator('[data-slot="treemap-tile"][data-conflict]')).toHaveCount(1)
    await expect(tile('src/app/router.ts')).toHaveAttribute('data-conflict', '')
    await expect(tile('src/app/router.ts')).toContainText('conflict')
    expect(await tile('src/app/router.ts').locator('> div').evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    await expectMarkOn(marks.nth(0), 'src/app/router.ts')
    await expectMarkOn(marks.nth(1), 'src/app/router.ts')
    const [first, second] = [await requireBox(marks.nth(0)), await requireBox(marks.nth(1))]
    expect(Math.abs(first.x - second.x)).toBeGreaterThanOrEqual(12)
    // Under forced colours a tint is not drawn: the disc that edits is full and the one that reads is not.
    await next.click()
    await expect(telemetry).toContainText('agents:0')
    const disc = (action: string) => marks.and(agentFigure.locator(`[data-action="${action}"]`)).locator('> span').evaluate((el) => getComputedStyle(el).backgroundColor)
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    expect(await disc('edit')).not.toBe(await disc('read'))
    await page.emulateMedia({ forcedColors: 'none', reducedMotion: 'reduce' })
    await next.click()
    await next.click()
    await expect(telemetry).toContainText('agents:2')

    // The legend is the actors, as toggles with the files each touched: pressed, the others step back and the line
    // under the map says what the actor is doing and where; Escape lets it go.
    const authToggle = agentFigure.getByRole('button', { name: /Auth agent/ })
    await expect(agentFigure.locator('[data-slot="treemap-actor"]')).toHaveCount(3)
    await expect(authToggle).toHaveAccessibleName('Auth agent parts touched: 2')
    await expect(agentFigure.getByRole('button', { name: /Docs agent/ })).toHaveAccessibleName('Docs agent parts touched: 0')
    const faded = (path: string) => tile(path).locator('> div').evaluate((el) => getComputedStyle(el).opacity)
    await authToggle.click()
    await expect(authToggle).toHaveAttribute('aria-pressed', 'true')
    expect(await faded('docs/guide.md')).toBe('0.45')
    expect(await faded('src/app/main.ts')).toBe('1')
    await expect(agentFigure.locator('[data-slot="treemap-detail"]')).toContainText('Adding token refresh')
    await expect(agentFigure.locator('[data-slot="treemap-detail"]')).toContainText('src/app/router.ts')
    await page.keyboard.press('Escape')
    await expect(authToggle).toHaveAttribute('aria-pressed', 'false')
    expect(await faded('docs/guide.md')).toBe('1')

    // Motion: with it on a disc glides to its next file; off, or with the system asking for less, it is there at once.
    const glides = async (mark: Locator) => {
      await mark.evaluate((el) => {
        const seen = new Set<string>()
        ;(window as unknown as { __markMoves: Set<string> }).__markMoves = seen
        el.addEventListener('transitionrun', (event) => seen.add((event as TransitionEvent).propertyName), { once: false })
      })
      await next.click()
      await waitFrames(page, 3)
      return page.evaluate(() => [...(window as unknown as { __markMoves: Set<string> }).__markMoves])
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    expect((await glides(marks.first())).some((property) => ['top', 'left', 'right', 'inset-inline-start'].includes(property))).toBe(true)
    // In Rich one light passes over the file an actor comes to edit; none passes over a conflict, which stays still.
    const light = (path: string) => tile(path).locator('[data-slot="attention-light"]')
    await expect(light('src/app/main.ts')).toHaveCount(1)
    await expectMarkOn(marks.first(), 'src/app/main.ts')
    await next.click()
    await expect(light('src/app/router.ts')).toHaveCount(1)
    // Counted as it is added, for a light that came and went would not be seen after.
    await tile('src/app/router.ts').evaluate((el) => {
      const seen = window as unknown as { __conflictLights: number }
      seen.__conflictLights = 0
      new MutationObserver((records) => {
        for (const record of records) for (const node of record.addedNodes) if (node instanceof Element && node.matches('[data-slot="attention-light"]')) seen.__conflictLights += 1
      }).observe(el, { childList: true, subtree: true })
    })
    await next.click()
    await expect(tile('src/app/router.ts')).toHaveAttribute('data-conflict', '')
    await waitFrames(page, 3)
    expect(await page.evaluate(() => (window as unknown as { __conflictLights: number }).__conflictLights)).toBe(0)
    await next.click()
    await expect(telemetry).toContainText('agents:0')
    await setBenchState(page, { motion: 'off' })
    expect(await glides(marks.first())).toEqual([])
    await expectMarkOn(marks.first(), 'src/app/router.ts')
    await setBenchState(page, { motion: 'premium' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await glides(marks.nth(1))).toEqual([])
    await expectMarkOn(marks.nth(1), 'src/app/router.ts')
    // Calm keeps the glide; Minimal, which keeps only the essential feedback, puts the disc in place at once.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'calm' })
    expect((await glides(marks.first())).some((property) => ['top', 'left', 'right', 'inset-inline-start'].includes(property))).toBe(true)
    await setBenchState(page, { motion: 'quiet' })
    expect(await glides(marks.first())).toEqual([])
    await expectMarkOn(marks.first(), 'src/app/router.ts')
    await next.click()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(agentFigure.locator('[data-slot="treemap-tile"][data-conflict]')).toHaveCount(1)
    await setBenchState(page, { motion: 'off' })
  })

  await test.step('Heatmap shows hover/focus tooltips, click selection, keyboard arrows and RTL tooltip positioning', async () => {
    const cells = heatmapFigure.locator('[data-slot="heatmap-cell"]')
    const tooltip = heatmapFigure.locator('[data-slot="heatmap-tooltip"]')
    const detail = heatmapFigure.locator('[data-slot="heatmap-detail"]')

    await expect(cells).toHaveCount(35)
    for (const level of ['0', '1', '2', '3', '4']) {
      expect(await heatmapFigure.locator(`[data-slot="heatmap-cell"][data-level="${level}"]`).count()).toBeGreaterThan(
        0,
      )
    }
    await expect(heatmapFigure.locator('thead')).toContainText('Feb')
    await expect(heatmapFigure.locator('thead')).toContainText('Mar')
    await expect(heatmapFigure.locator('[data-slot="heatmap-legend"]')).toBeVisible()

    const feb11 = heatmapFigure.locator('[data-slot="heatmap-cell"][data-date="2026-02-11"]')
    const feb18 = heatmapFigure.locator('[data-slot="heatmap-cell"][data-date="2026-02-18"]')
    const feb25 = heatmapFigure.locator('[data-slot="heatmap-cell"][data-date="2026-02-25"]')
    const mar11 = heatmapFigure.locator('[data-slot="heatmap-cell"][data-date="2026-03-11"]')

    await expect(feb11).toHaveAttribute('aria-pressed', 'true')
    await expect(detail).toContainText('8 commits')

    // LTR hover over week 4 (data-align="center", data-side="top") centers tooltip over the cell.
    await heatmapFigure.scrollIntoViewIfNeeded()
    await mar11.hover()
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toContainText('12 commits')
    await expect(tooltip).toHaveAttribute('data-side', 'top')
    await expect(tooltip).toHaveAttribute('data-align', 'center')

    const ltrCellBox = await requireBox(mar11)
    const ltrTipBox = await requireBox(tooltip)
    expect(Math.abs(ltrTipBox.x + ltrTipBox.width / 2 - (ltrCellBox.x + ltrCellBox.width / 2))).toBeLessThanOrEqual(4)
    expect(ltrTipBox.y + ltrTipBox.height).toBeLessThanOrEqual(ltrCellBox.y)

    // Clicking selects the cell and updates telemetry + detail readout; Escape dismisses tooltip.
    await mar11.click()
    await expect(mar11).toHaveAttribute('aria-pressed', 'true')
    await expect(feb11).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('heatmap:2026-03-11')
    await expect(detail).toContainText('12 commits')
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()

    // LTR ArrowRight moves forward one week (+7 days).
    await feb18.focus()
    await expect(tooltip).toBeVisible()
    await page.keyboard.press('ArrowRight')
    await expect(feb25).toBeFocused()
    await expect(tooltip).toContainText('9 commits')
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()
    await page.mouse.move(0, 0)

    // RTL: grid reverses inline order, ArrowLeft advances +7 days, and centered/start tooltips stay aligned inside figure.
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)

    const rtlWeek0Box = await requireBox(feb11)
    const rtlWeek4Box = await requireBox(mar11)
    expect(rtlWeek0Box.x).toBeGreaterThan(rtlWeek4Box.x)

    await feb18.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(feb25).toBeFocused()
    await page.keyboard.press('Escape')

    // Center-aligned RTL tooltip must translate(+50%, -100%) to stay centered over its cell inside the figure.
    await mar11.focus()
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toHaveAttribute('data-side', 'top')
    await expect(tooltip).toHaveAttribute('data-align', 'center')
    const rtlFigBox = await requireBox(heatmapFigure)
    const rtlCenterCellBox = await requireBox(mar11)
    const rtlCenterTipBox = await requireBox(tooltip)
    expect(rtlCenterTipBox.x).toBeGreaterThanOrEqual(rtlFigBox.x - 1.5)
    expect(rtlCenterTipBox.x + rtlCenterTipBox.width).toBeLessThanOrEqual(rtlFigBox.x + rtlFigBox.width + 1.5)
    expect(
      Math.abs(rtlCenterTipBox.x + rtlCenterTipBox.width / 2 - (rtlCenterCellBox.x + rtlCenterCellBox.width / 2)),
      'RTL centered heatmap tooltip must center over its trigger cell',
    ).toBeLessThanOrEqual(4)

    // Start-aligned RTL tooltip stays inside the figure at the inline-start (right) edge.
    await feb11.focus()
    await expect(tooltip).toHaveAttribute('data-align', 'start')
    const rtlStartTipBox = await requireBox(tooltip)
    expect(rtlStartTipBox.x).toBeGreaterThanOrEqual(rtlFigBox.x - 1.5)
    expect(rtlStartTipBox.x + rtlStartTipBox.width).toBeLessThanOrEqual(rtlFigBox.x + rtlFigBox.width + 1.5)

    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    })
    await page.mouse.move(0, 0)
    await setBenchState(page, { dir: 'ltr' })
  })

  await test.step('MermaidDiagram draws a real flowchart SVG with accessible label and source/diagram toggle', async () => {
    const diagram = mermaidSection.locator('[data-slot="mermaid-diagram"]')
    await expect(diagram).toHaveAttribute('data-state', 'drawn', { timeout: 20_000 })

    const drawing = mermaidSection.getByRole('img', { name: 'Release pipeline' })
    await expect(drawing).toBeVisible()
    const svg = drawing.locator('svg')
    await expect(svg).toContainText('Ingest')
    await expect(svg).toContainText('Validate')
    await expect(svg).toContainText('Publish')
    const svgBox = await requireBox(svg)
    expect(svgBox.width).toBeGreaterThan(80)
    expect(svgBox.height).toBeGreaterThan(30)
    // Mermaid measures in the body and takes it away at the end. A change of look draws again: wait for that one too.
    await expect(page.locator('body > [id^="dsigrid-diagram"]')).toHaveCount(0)

    // Toggle to source view and back to drawn diagram.
    await mermaidSection.getByRole('button', { name: 'Show source', exact: true }).click()
    await expect(telemetry).toContainText('mermaid:source')
    const source = mermaidSection.getByTestId('mermaid-source')
    await expect(source).toBeVisible()
    await expect(source).toContainText('flowchart LR')
    await expect(source).toContainText('A[Ingest] --> B[Validate]')

    await mermaidSection.getByRole('button', { name: 'Show diagram', exact: true }).click()
    await expect(telemetry).toContainText('mermaid:diagram')
    await expect(diagram).toHaveAttribute('data-state', 'drawn', { timeout: 20_000 })
    await expect(drawing.locator('svg')).toContainText('Publish')
  })

  await test.step('every chart, map, heatmap and diagram shrinks cleanly across [720, 360, 240] and passes light/dark/RTL audits', async () => {
    const widths: Record<number, { line: number; bar: number; combo: number; pie: number; gauge: number; treemap: number; filemap: number }> = {}

    for (const width of [720, 360, 240] as const) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expectAllPlotsFitStage(stage)
      widths[width] = {
        line: await readPlotWidth(lineFigure, 'svg.recharts-surface'),
        bar: await readPlotWidth(barFigure, 'svg.recharts-surface'),
        combo: await readPlotWidth(comboFigure, 'svg.recharts-surface'),
        pie: await readPlotWidth(pieFigure, 'svg.recharts-surface'),
        gauge: await readPlotWidth(gaugeFigure, 'svg.recharts-surface'),
        treemap: await readPlotWidth(treemapFigure, '[data-slot="treemap-map"]'),
        filemap: await readPlotWidth(filemapFigure, '[data-slot="treemap-map"]'),
      }
    }

    for (const key of ['line', 'bar', 'combo', 'treemap', 'filemap'] as const) {
      expect(widths[720]![key], `${key} shrinks 720 -> 360`).toBeGreaterThan(widths[360]![key])
      expect(widths[360]![key], `${key} shrinks 360 -> 240`).toBeGreaterThan(widths[240]![key])
    }
    for (const key of ['pie', 'gauge'] as const) {
      expect(widths[720]![key], `${key} shrinks 720 -> 240`).toBeGreaterThan(widths[240]![key])
      expect(widths[360]![key], `${key} shrinks 360 -> 240`).toBeGreaterThan(widths[240]![key])
    }

    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('forecast:on')
        await expect(telemetry).toContainText('bars:stacked')
        await expect(telemetry).toContainText('gauge:70%')
        await expect(telemetry).toContainText('treemap:rs')
        await expect(telemetry).toContainText('filemap:docs/guide.md')
        await expect(telemetry).toContainText('heatmap:2026-03-11')
        await expect(telemetry).toContainText('mermaid:diagram')
      },
    })
  })

  assertNoErrors()
})

test.describe('Charts on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap controls, tiles and heatmap cells, 44px touch targets and mobile audit pass in light, dark and RTL', async ({
    page,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'charts')
    const telemetry = stage.getByTestId('charts-telemetry')
    const treemapFigure = stage.getByRole('figure', { name: 'Files by language' })
    const filemapFigure = stage.getByRole('figure', { name: 'Repository files' })
    const heatmapFigure = stage.getByRole('figure', { name: 'Commit activity' })
    const mermaidSection = stage.getByTestId('mermaid-section')
    const diagram = mermaidSection.locator('[data-slot="mermaid-diagram"]')

    await expect(diagram).toHaveAttribute('data-state', 'drawn', { timeout: 20_000 })

    // Tap interactive chart controls.
    await stage.getByRole('button', { name: 'Stacked bars', exact: true }).tap()
    await expect(telemetry).toContainText('bars:stacked')

    await stage.getByRole('button', { name: 'Step gauge +10%', exact: true }).tap()
    await expect(telemetry).toContainText('gauge:70%')
    await expect(
      stage.getByRole('figure', { name: 'Quarterly goal completion' }).locator('[data-slot="chart-center"]'),
    ).toContainText('70%')

    // Tap Treemap and FileMap tiles.
    const pyTile = treemapFigure.getByRole('button', { name: /Python/ })
    await pyTile.tap()
    await expect(pyTile).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('treemap:py')

    const guideTile = filemapFigure.getByRole('button', { name: /docs\/guide\.md/ })
    await guideTile.tap()
    await expect(guideTile).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('filemap:docs/guide.md')

    // Tap a Heatmap cell and dismiss its floating tooltip before scheme/dir sweeps.
    const mar11 = heatmapFigure.locator('[data-slot="heatmap-cell"][data-date="2026-03-11"]')
    await mar11.tap()
    await expect(mar11).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('heatmap:2026-03-11')
    await page.keyboard.press('Escape')

    // Tap Mermaid source toggle round-trip.
    await mermaidSection.getByRole('button', { name: 'Show source', exact: true }).tap()
    await expect(telemetry).toContainText('mermaid:source')
    await mermaidSection.getByRole('button', { name: 'Show diagram', exact: true }).tap()
    await expect(telemetry).toContainText('mermaid:diagram')
    await expect(diagram).toHaveAttribute('data-state', 'drawn', { timeout: 20_000 })

    await expectNoHorizontalOverflow(stage)
    await expectAllPlotsFitStage(stage)
    await expectChartButtonTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectAllPlotsFitStage(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectAllPlotsFitStage(stage)
    await expectChartButtonTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
