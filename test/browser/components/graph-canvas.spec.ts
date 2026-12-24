// Per-component Playwright E2E suite for `GraphCanvas` and `GraphLegend`:
// `model="graph"` with open group `Orders` containing `Cart`, routed edge `gateway -> store`, real computed node/edge
// geometry, pointer & keyboard selection, real `page.mouse` drag of a `movable` node revealing `'Reset the layout'`
// and restoring coordinates on reset, Zoom in / Zoom out / Fit the view toolbar controls, `GraphLegend` in light & dark
// modes, a coloured architecture (kinds, areas, coloured lines, flow beads), live container resizing `[720, 360, 240]`, RTL, `expectResponsiveSweep`, and `390x844` touch mobile audit.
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

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/** Reads the live CSS scale factor of React Flow's `.react-flow__viewport`. */
async function readViewportScale(graph: Locator): Promise<number> {
  return graph.locator('.react-flow__viewport').evaluate((el) => {
    const transform = getComputedStyle(el).transform
    if (!transform || transform === 'none') return 1
    return new DOMMatrixReadOnly(transform).a
  })
}

test('GraphCanvas nodes, edges, selection, drag move & reset, zoom/fit, GraphLegend, resizing and RTL', async ({
  page,
}) => {
  const { stage, assertNoErrors } = await openBench(page, 'graph-canvas')
  const telemetry = stage.getByTestId('graph-telemetry')
  const graph = stage.getByRole('group', { name: 'Service map', exact: true })
  const legend = stage.getByRole('list', { name: 'Service map key', exact: true })

  const gatewayNode = graph.locator('[data-slot="graph-node"][data-node-id="gateway"]')
  const ordersNode = graph.locator('[data-slot="graph-node"][data-node-id="orders"]')
  const ordersGroup = graph.locator('[data-slot="graph-group"][data-thing="orders"]')
  const cartNode = graph.locator('[data-slot="graph-node"][data-node-id="cart"]')
  const storeNode = graph.locator('[data-slot="graph-node"][data-node-id="store"]')

  await test.step('nodes, open Orders group containing Cart, and routed edges render visibly with real computed geometry', async () => {
    await expect(graph).toBeVisible()
    await expect(gatewayNode).toBeVisible()
    await expect(ordersNode).toBeVisible()
    await expect(cartNode).toBeVisible()
    await expect(storeNode).toBeVisible()

    // Open group exposes group role/label and geometrically frames Cart beneath its 44px title bar.
    await expect(ordersGroup).toHaveAttribute('role', 'group')
    await expect(ordersGroup).toHaveAttribute('aria-label', 'Orders, open, holds 1')
    await expect(ordersNode).toHaveAttribute('aria-expanded', 'true')

    const canvasBox = await requireBox(graph)
    for (const node of [gatewayNode, ordersNode, cartNode, storeNode]) {
      const box = await requireBox(node)
      expect(box.width).toBeGreaterThan(80)
      expect(box.height).toBeGreaterThanOrEqual(40)
      expect(box.x).toBeGreaterThanOrEqual(canvasBox.x - 1)
      expect(box.y).toBeGreaterThanOrEqual(canvasBox.y - 1)
      expect(box.x + box.width).toBeLessThanOrEqual(canvasBox.x + canvasBox.width + 1)
      expect(box.y + box.height).toBeLessThanOrEqual(canvasBox.y + canvasBox.height + 1)
    }

    const groupBox = await requireBox(ordersGroup)
    const cartBox = await requireBox(cartNode)
    expect(cartBox.x).toBeGreaterThanOrEqual(groupBox.x)
    expect(cartBox.y).toBeGreaterThanOrEqual(groupBox.y + 40)
    expect(cartBox.x + cartBox.width).toBeLessThanOrEqual(groupBox.x + groupBox.width + 1)
    expect(cartBox.y + cartBox.height).toBeLessThanOrEqual(groupBox.y + groupBox.height + 1)

    // All three edges render as SVG paths with real geometry, and `gateway -> store` follows its explicit route.
    for (const edgeId of ['gateway-store', 'gateway-orders', 'orders-store']) {
      const edgePath = graph.locator(`.react-flow__edge[data-id="${edgeId}"] path.react-flow__edge-path`)
      await expect(edgePath).toHaveCount(1)
      const d = await edgePath.getAttribute('d')
      expect(d).toBeTruthy()
      const edgeBox = await requireBox(edgePath)
      expect(edgeBox.width + edgeBox.height).toBeGreaterThan(10)
    }
    await expect(
      graph.locator('.react-flow__edge[data-id="gateway-store"] path.react-flow__edge-path'),
    ).toHaveAttribute('d', 'M200,44 L232,44 L232,284 L200,284')
  })

  await test.step('selecting nodes via click and keyboard updates aria-current and telemetry', async () => {
    await gatewayNode.click()
    await expect(gatewayNode).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('selected:gateway')

    await cartNode.click()
    await expect(cartNode).toHaveAttribute('aria-current', 'true')
    await expect(gatewayNode).not.toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('selected:cart')

    // Keyboard navigation in graph mode (`direction="down"`): ArrowRight steps order, ArrowDown enters open group,
    // End/Home jump to bounds, and Enter commits selection.
    await gatewayNode.focus()
    await expect(gatewayNode).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(ordersNode).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(cartNode).toBeFocused()
    await page.keyboard.press('End')
    await expect(storeNode).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(storeNode).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('selected:store')

    await page.keyboard.press('Home')
    await expect(gatewayNode).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(gatewayNode).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('selected:gateway')
  })

  await test.step('dragging a movable node with page.mouse updates position, detaches routed edge, reveals Reset the layout and restores coordinates', async () => {
    const resetBtn = graph.getByRole('button', { name: 'Reset the layout', exact: true })
    const routedEdgePath = graph.locator('.react-flow__edge[data-id="gateway-store"] path.react-flow__edge-path')

    await expect(resetBtn).toHaveCount(0)
    await storeNode.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)

    const beforeStore = await requireBox(storeNode)
    const initialRouteD = await routedEdgePath.getAttribute('d')
    expect(initialRouteD).toBe('M200,44 L232,44 L232,284 L200,284')

    // Real pointer drag beyond `DRAG_AFTER` (4px) moves Store horizontally inside the canvas.
    const startX = beforeStore.x + beforeStore.width / 2
    const startY = beforeStore.y + beforeStore.height / 2
    await page.mouse.move(startX, startY)
    await page.mouse.down()
    await page.mouse.move(startX + 120, startY - 12, { steps: 10 })
    await page.mouse.up()
    await waitFrames(page, 3)

    await expect(resetBtn).toBeVisible()
    await expect(telemetry).toContainText('move:store@')
    await expect(telemetry).toContainText('moves:1')

    const movedStore = await requireBox(storeNode)
    expect(movedStore.x).toBeGreaterThan(beforeStore.x + 80)
    expect(await routedEdgePath.getAttribute('d')).not.toBe(initialRouteD)

    // Clicking `'Reset the layout'` restores Store to its initial coordinates, restores the route and hides Reset.
    await resetBtn.click()
    await waitFrames(page, 3)
    await expect(resetBtn).toHaveCount(0)

    const restoredStore = await requireBox(storeNode)
    expect(Math.abs(restoredStore.x - beforeStore.x)).toBeLessThanOrEqual(2)
    expect(Math.abs(restoredStore.y - beforeStore.y)).toBeLessThanOrEqual(2)
    await expect(routedEdgePath).toHaveAttribute('d', initialRouteD!)

    // Keyboard move (`Alt+ArrowRight`) also moves a focused node and resets cleanly.
    await storeNode.focus()
    await page.keyboard.press('Alt+ArrowRight')
    await expect(resetBtn).toBeVisible()
    // The canvas draws a node's new place a frame after the state that shows or hides Reset: wait for the place itself.
    await expect.poll(async () => (await requireBox(storeNode)).x).toBeGreaterThan(beforeStore.x + 10)
    await resetBtn.click()
    await expect(resetBtn).toHaveCount(0)
    // The button goes one frame before the node is drawn back in its place.
    await expect.poll(async () => Math.abs((await requireBox(storeNode)).x - beforeStore.x)).toBeLessThanOrEqual(2)
  })

  await test.step('Zoom in, Zoom out and Fit the view toolbar controls update scale cleanly', async () => {
    const zoomInBtn = graph.getByRole('button', { name: 'Zoom in', exact: true })
    const zoomOutBtn = graph.getByRole('button', { name: 'Zoom out', exact: true })
    const fitBtn = graph.getByRole('button', { name: 'Fit the view', exact: true })

    // The bar floats over the drawing: without shadows (forced colours) it keeps a line around it.
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(graph.locator('[data-slot="graph-view-bar"]')).toHaveCSS('border-top-width', '1px')
    await page.emulateMedia({ forcedColors: 'none' })

    const initialScale = await readViewportScale(graph)
    const initialWidth = (await requireBox(gatewayNode)).width

    await zoomInBtn.click()
    await expect.poll(() => readViewportScale(graph)).toBeGreaterThan(initialScale + 0.05)
    expect((await requireBox(gatewayNode)).width).toBeGreaterThan(initialWidth + 8)

    await zoomOutBtn.click()
    await zoomOutBtn.click()
    await expect.poll(() => readViewportScale(graph)).toBeLessThan(initialScale - 0.05)
    expect((await requireBox(gatewayNode)).width).toBeLessThan(initialWidth - 8)

    await fitBtn.click()
    await expect.poll(async () => Math.abs((await readViewportScale(graph)) - initialScale)).toBeLessThan(0.03)
    await waitFrames(page, 2)
  })

  await test.step('GraphLegend displays all line styles and counts clearly in light and dark modes', async () => {
    const entries = legend.locator('[data-slot="graph-legend-entry"]')
    await expect(legend).toBeVisible()
    await expect(entries).toHaveCount(3)
    await expect(entries.nth(0)).toContainText('Routes')
    await expect(entries.nth(1)).toContainText('Reads')
    await expect(entries.nth(2)).toContainText('Writes')

    const readSamples = () =>
      entries.locator('svg line.sigrid-graph-sample').evaluateAll((lines) =>
        lines.map((line) => {
          const style = getComputedStyle(line)
          return { stroke: style.stroke, dash: style.strokeDasharray }
        }),
      )

    const lightSamples = await readSamples()
    expect(lightSamples).toHaveLength(3)
    for (const sample of lightSamples) {
      expect(sample.stroke).not.toBe('none')
      expect(sample.stroke).not.toBe('')
    }
    expect(lightSamples[0]?.dash).toBe('none')
    expect(lightSamples[1]?.dash).not.toBe('none')
    expect(lightSamples[2]?.dash).not.toBe('none')
    expect(new Set(lightSamples.map((s) => s.stroke)).size).toBeGreaterThanOrEqual(2)

    await setBenchState(page, { scheme: 'dark' })
    await waitFrames(page, 2)
    await expect(legend).toBeVisible()
    const darkSamples = await readSamples()
    expect(darkSamples).toHaveLength(3)
    expect(darkSamples.some((s, i) => s.stroke !== lightSamples[i]?.stroke)).toBe(true)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light' })
    await waitFrames(page, 2)
  })

  await test.step('a coloured architecture: kinds worn by things and areas, a dashed boundary chosen as an area, coloured lines, and flow beads only where continuous motion plays', async () => {
    const arch = stage.getByRole('group', { name: 'Runtime architecture', exact: true })
    const key = stage.getByRole('list', { name: 'Architecture key', exact: true })
    const areaTelemetry = stage.getByTestId('graph-architecture-telemetry')
    const show = stage.getByRole('button', { name: 'Show the diagrams', exact: true })
    await show.click()
    await arch.scrollIntoViewIfNeeded()
    const router = arch.locator('[data-slot="graph-node"][data-node-id="router"]')
    const policy = arch.locator('[data-slot="graph-node"][data-node-id="policy"]')
    const boundary = arch.locator('[data-slot="graph-group"][data-thing="boundary"]')
    const runtime = arch.locator('[data-slot="graph-group"][data-thing="runtime"]')
    await expect(router).toBeVisible()

    // A thing wears the colour of its kind: a 1px line of the theme's shade of it, and a ground that is not the plain raised one.
    const worn = (node: Locator) =>
      node.evaluate((el) => {
        const style = getComputedStyle(el)
        return { hue: el.getAttribute('data-mark-hue'), border: style.borderTopColor, width: style.borderTopWidth, ground: style.backgroundColor }
      })
    const routerLook = await worn(router)
    const policyLook = await worn(policy)
    expect(routerLook.hue).toBe('8')
    expect(policyLook.hue).toBe('1')
    expect(routerLook.width).toBe('1px')
    expect(routerLook.border).not.toBe(policyLook.border)
    expect(routerLook.ground).not.toBe(policyLook.ground)

    // The areas: a solid container and, nested in it, a dashed boundary; each in the colour of its kind.
    expect(await runtime.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('solid')
    expect(await boundary.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('dashed')
    const runtimeBox = await requireBox(runtime)
    const boundaryBox = await requireBox(boundary)
    expect(boundaryBox.x).toBeGreaterThan(runtimeBox.x)
    expect(boundaryBox.y).toBeGreaterThan(runtimeBox.y)
    expect(boundaryBox.y + boundaryBox.height).toBeLessThanOrEqual(runtimeBox.y + runtimeBox.height)

    // An area is chosen by its title: the app hears it, and the frame says it.
    const card = page.locator('[data-slot="popover-content"][data-graph-details]')
    const pane = arch.locator('.react-flow__pane')
    await arch.locator('[data-slot="graph-node"][data-node-id="boundary"]').click()
    await expect(areaTelemetry).toHaveText('area:boundary')
    await expect(boundary).toHaveAttribute('data-chosen', 'true')
    await expect(card).toBeVisible()
    await escapeLayer(page, card)
    await expect(card).toHaveCount(0)
    await pane.click({ position: { x: 8, y: 8 } })
    await expect(areaTelemetry).toHaveText('area:none')

    // The card of the chosen thing: it hangs from the thing, says what the app gave it, and Escape closes it with the
    // thing still chosen and the focus back on it. A press on the thing shows it again.
    const adapters = arch.locator('[data-slot="graph-node"][data-node-id="adapters"]')
    await adapters.click()
    await expect(areaTelemetry).toHaveText('area:adapters')
    await expect(card).toBeVisible()
    await expect(card).toContainText('Provider adapters')
    await expect(card).toContainText('Leads to Provider CLIs (native CLI / ACP), Answer transport (decode events)')
    const cardBox = await requireBox(card)
    const adaptersBox = await requireBox(adapters)
    expect(cardBox.y).toBeGreaterThanOrEqual(adaptersBox.y + adaptersBox.height)
    await escapeLayer(page, card)
    await expect(card).toHaveCount(0)
    await expect(areaTelemetry).toHaveText('area:adapters')
    await expect(adapters).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(card).toBeVisible()
    await escapeLayer(page, card)
    await expect(card).toHaveCount(0)
    await expect(adapters).toBeFocused()
    await page.keyboard.press('Space')
    await expect(card).toBeVisible()
    await page.mouse.move(adaptersBox.x + 10, adaptersBox.y + 10)
    await page.keyboard.down('Control')
    try {
      await page.mouse.wheel(0, -60)
    } finally {
      await page.keyboard.up('Control')
    }
    await expect(card).toHaveCount(0)
    await expect(areaTelemetry).toHaveText('area:adapters')
    await arch.getByRole('button', { name: 'Fit the view', exact: true }).click()
    await adapters.click()
    await expect(card).toBeVisible()
    // Outside dismissal starts on pointerdown, before React Flow reports the pane click.
    await pane.click({ position: { x: 8, y: 8 }, delay: 80 })
    await expect(card).toHaveCount(0)
    await expect(areaTelemetry).toHaveText('area:adapters')
    await pane.click({ position: { x: 8, y: 8 } })
    await expect(areaTelemetry).toHaveText('area:none')
    await expect(card).toHaveCount(0)

    // The lines have the colours of the palette, and the key shows the same ones beside the kinds of thing.
    const strokeOf = (id: string) => arch.locator(`.react-flow__edge[data-id="${id}"] .react-flow__edge-path`).evaluate((el) => getComputedStyle(el).stroke)
    const request = await strokeOf('a2')
    const answer = await strokeOf('a9')
    expect(request).not.toBe(answer)
    await expect(key.locator('[data-slot="graph-legend-thing"] svg')).toHaveCount(7)
    await expect(key.getByRole('listitem').filter({ hasText: 'Area' })).toContainText('Area 1')
    await expect(key.locator('svg line.sigrid-graph-sample + circle')).toHaveCount(1)
    await expect(key.locator('svg line.sigrid-graph-sample')).toHaveCount(3)
    expect(await key.locator('svg line.sigrid-graph-sample').first().evaluate((el) => getComputedStyle(el).stroke)).toBe(request)

    // Both ends name the activity. The fixed mark stays when moving beads are held.
    await expect(router).toHaveAccessibleDescription(/Running, to Execution policy/)
    await expect(policy).toHaveAccessibleDescription(/Running, from Command router/)
    await expect(adapters).toHaveAccessibleDescription(/native CLI \/ ACP, Running, to Provider CLIs/)
    const running = arch.locator('[data-slot="graph-running"]')
    const travelling = arch.locator('[data-slot="graph-flow"]')
    await expect(running).toHaveCount(6)
    await expect(running.first()).toHaveCSS('stroke-width', '7px')
    expect(Number.parseFloat(await arch.locator('.react-flow__edge[data-id="a2"] .react-flow__edge-path').evaluate((el) => getComputedStyle(el).strokeWidth))).toBeGreaterThanOrEqual(2)
    await expect(travelling).toHaveCount(0)
    // The suite runs with the system's reduced motion: nothing travels there, whatever the preset.
    await setBenchState(page, { motion: 'premium' })
    await waitFrames(page, 2)
    await expect(running).toHaveCount(6)
    await expect(travelling).toHaveCount(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(travelling).toHaveCount(6)
    await expect(travelling.first()).toHaveCSS('animation-iteration-count', 'infinite')
    await arch.evaluate((el) => el.style.setProperty('--motion-t-loop', '595ms'))
    await expect(travelling.first()).toHaveCSS('animation-duration', '2.38s')
    await arch.evaluate((el) => el.style.removeProperty('--motion-t-loop'))
    // The label and its backing paint after the beads, keeping the words readable as a bead passes.
    await expect(arch.locator('.react-flow__edge[data-id="a7"] [data-slot="graph-flow"] ~ * .react-flow__edge-text')).toHaveText('native CLI / ACP')
    // Calm holds continuous motion; so does turning motion off.
    await setBenchState(page, { motion: 'calm' })
    await expect(travelling).toHaveCount(0)
    await expect(running).toHaveCount(6)
    await setBenchState(page, { motion: 'off' })
    await expect(travelling).toHaveCount(0)
    await expect(running).toHaveCount(6)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitFrames(page, 2)
    await expectCleanAudit(page)
    await show.click()
    await expect(arch).toHaveCount(0)
    await graph.scrollIntoViewIfNeeded()
  })

  await test.step('in the tree a double press on a thing opens and closes what hangs from it, as its arrow does', async () => {
    const show = stage.getByRole('button', { name: 'Show the diagrams', exact: true })
    await show.click()
    const plan = stage.getByRole('tree', { name: 'Plan', exact: true })
    await plan.scrollIntoViewIfNeeded()
    const launch = plan.locator('[data-slot="graph-node"][data-node-id="launch"]')
    const copy = plan.locator('[data-slot="graph-node"][data-node-id="copy"]')
    await expect(copy).toBeVisible()
    await expect(launch).toHaveAttribute('aria-expanded', 'true')
    await launch.dblclick()
    await expect(launch).toHaveAttribute('aria-expanded', 'false')
    await expect(copy).toHaveCount(0)
    await launch.dblclick()
    await expect(launch).toHaveAttribute('aria-expanded', 'true')
    await expect(copy).toBeVisible()
    // The arrow still closes it with one press.
    await launch.locator('[data-slot="graph-toggle"]').click()
    await expect(launch).toHaveAttribute('aria-expanded', 'false')
    await launch.dblclick()
    await expect(launch).toHaveAttribute('aria-expanded', 'true')
    // A thing with nothing hanging from it stays as it is.
    await copy.dblclick()
    await expect(copy).toBeVisible()
    // A card can hold a link. Tab reaches it from the node and Escape returns to that node.
    const card = page.locator('[data-graph-details]')
    const link = card.getByRole('link', { name: 'Back to the plan' })
    await expect(link).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(link).toBeFocused()
    await escapeLayer(page, card)
    await expect(copy).toBeFocused()
    await expect(card).toHaveCount(0)
    await page.keyboard.press('Enter')
    await expect(link).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(link).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#plan$/)
    await copy.click()
    await expect(link).toBeVisible()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(card.getByRole('button', { name: 'Remove Copy' })).toBeFocused()
    // Controlled removal clears the selection and data in one render. No stale details request is valid.
    await page.keyboard.press('Enter')
    await expect(card).toHaveCount(0)
    await expect(copy).toHaveCount(0)
    await expect(launch).toBeVisible()
    await show.click()
    await expect(plan).toHaveCount(0)
    await graph.scrollIntoViewIfNeeded()
  })

  await test.step('resizing across [720, 360, 240] keeps canvas contained without overflow and passes RTL & responsive sweep', async () => {
    const widths: Record<number, number> = {}
    for (const width of [720, 360, 240] as const) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      const stageBox = await requireBox(stage)
      const canvasBox = await requireBox(graph)
      expect(canvasBox.x).toBeGreaterThanOrEqual(stageBox.x - 1.5)
      expect(canvasBox.x + canvasBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)
      widths[width] = canvasBox.width
    }
    expect(widths[720]!).toBeGreaterThan(widths[360]!)
    expect(widths[360]!).toBeGreaterThan(widths[240]!)

    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('selected:gateway')
      },
    })
  })

  assertNoErrors()
})

test.describe('GraphCanvas on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap selection, zoom/fit controls, GraphLegend, touch targets and mobile audit pass in light, dark and RTL', async ({
    page,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'graph-canvas')
    const telemetry = stage.getByTestId('graph-telemetry')
    const graph = stage.getByRole('group', { name: 'Service map', exact: true })
    const legend = stage.getByRole('list', { name: 'Service map key', exact: true })
    const gatewayNode = graph.locator('[data-slot="graph-node"][data-node-id="gateway"]')
    const storeNode = graph.locator('[data-slot="graph-node"][data-node-id="store"]')

    await expect(gatewayNode).toBeVisible()
    await expect(storeNode).toBeVisible()
    await expect(legend).toBeVisible()

    // Tap selection on touch viewport updates aria-current and telemetry.
    await gatewayNode.tap()
    await expect(gatewayNode).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('selected:gateway')

    // Tap Zoom in then Fit the view to verify toolbar controls stay responsive under touch.
    const initialScale = await readViewportScale(graph)
    await graph.getByRole('button', { name: 'Zoom in', exact: true }).tap()
    await expect.poll(() => readViewportScale(graph)).toBeGreaterThan(initialScale + 0.05)
    await graph.getByRole('button', { name: 'Fit the view', exact: true }).tap()
    await expect.poll(async () => Math.abs((await readViewportScale(graph)) - initialScale)).toBeLessThan(0.03)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await stage.getByRole('button', { name: 'Show the diagrams', exact: true }).tap()
    const architecture = stage.getByRole('group', { name: 'Runtime architecture' })
    const callers = architecture.locator('[data-node-id="callers"]')
    const entry = architecture.locator('[data-node-id="entry"]')
    const title = architecture.getByText('Local package', { exact: true })
    await architecture.scrollIntoViewIfNeeded()
    await expect(callers).toBeInViewport({ ratio: 0.99 })
    await expect(entry).toBeInViewport({ ratio: 0.99 })
    await callers.press('ArrowDown')
    await expect(architecture.locator('[data-node-id="runtime"]')).toBeFocused()
    await expect.poll(() => title.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const text = range.getBoundingClientRect()
      const frame = el.closest('[data-slot="graph"]')!.getBoundingClientRect()
      return text.left >= frame.left && text.right <= frame.right
    })).toBe(true)
    await architecture.getByRole('button', { name: 'Fit the view', exact: true }).tap()
    await expect(entry).toBeInViewport({ ratio: 0.99 })
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await expect.poll(() => callers.evaluate((el) => {
      const label = el.querySelector('.truncate')!.parentElement!
      return el.clientHeight >= label.scrollHeight && label.scrollHeight > 56
    })).toBe(true)
    // Both ends of the route scale with the type, while moves keep the app's original coordinates.
    await expect(graph.locator('.react-flow__edge[data-id="gateway-store"] .react-flow__edge-path')).toHaveAttribute('d', 'M400,88 L464,88 L464,568 L400,568')
    await gatewayNode.press('Alt+ArrowRight')
    await expect(telemetry).toContainText('move:gateway@40,16')

    assertNoErrors()
  })
})
