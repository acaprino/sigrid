// All 21 notations, exported image dimensions, graph edits, narrow/RTL layouts and touch zoom.
import { test, expect } from 'playwright/test'
import { DIAGRAM_TYPES } from '../../../src/assemblies/diagram-model'
import { samples } from '../../../showcase/diagram-examples'
import {
  expectNoHorizontalOverflow, expectResponsiveSweep, expectTouchTargets,
  installAudioSpy, getAudioSpy, openBench,
} from '../helpers/component-contract'

test('Diagram renders the catalogue, exports full images and preserves controlled edits', async ({ page }) => {
  await installAudioSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'diagram')
  const diagram = stage.locator('[data-slot="diagram"]')
  const svg = diagram.locator('svg[data-slot="diagram-notation"]')
  const button = (name: string) => stage.getByRole('button', { name, exact: true })
  await test.step('all notation is visible with finite coordinates and accessible names', async () => {
    for (const type of DIAGRAM_TYPES) {
      await expect(diagram).toHaveAttribute('data-type', type)
      const sample = samples[type]
      await expect(svg).toHaveAccessibleName(sample.title)
      await expect(svg.locator('[data-slot="diagram-node"]')).toHaveCount(sample.nodes.length)
      await expect(svg.locator('[data-slot="diagram-edge"]')).toHaveCount(sample.edges.length)
      expect(await svg.evaluate(el => !/NaN|Infinity/.test(el.outerHTML) && el.getBoundingClientRect().width > 0)).toBe(true)
      if (type === 'sequence') {
        await button('Repeated calls').click()
        await expect(svg.locator('[data-slot="diagram-edge"]')).toHaveCount(3)
        await button('Edit graph').click()
        const messages = stage.locator('.react-flow__edge')
        await expect(messages).toHaveCount(2)
        await expect(stage.locator('[data-slot="diagram-loop"]')).toContainText('log')
        await messages.first().press('Delete')
        await expect(messages).toHaveCount(1)
        await button('Show notation').click()
        await expect(svg.locator('[data-slot="diagram-edge"]')).toHaveCount(2)
        await expect(svg).toContainText('status')
        await button('Edit graph').click()
        await stage.locator('[data-slot="diagram-loop"] button').click()
        await button('Show notation').click()
        await expect(svg.locator('[data-slot="diagram-edge"]')).toHaveCount(1)
        await expect(svg).not.toContainText('log')
      }
      await button('Next').click()
    }
  })
  await test.step('Markdown draws a complete model and falls back to source for invalid input', async () => {
    await button('Markdown').click()
    const block = stage.getByTestId('diagram-markdown')
    const mdSvg = block.locator('svg[data-slot="diagram-notation"]')
    await expect(mdSvg).toHaveCount(1)
    await expect(block).toContainText('{"type":"unknown"}')

    const mdWidth = (await mdSvg.boundingBox())!.width
    await block.getByRole('button', { name: 'Zoom in', exact: true }).click()
    await expect(block.getByRole('button', { name: 'Reset zoom', exact: true })).toHaveText('125%')
    await expect.poll(async () => (await mdSvg.boundingBox())?.width ?? 0).toBeGreaterThan(mdWidth)

    await block.getByRole('button', { name: 'Show source', exact: true }).click()
    const hideSource = block.getByRole('button', { name: 'Hide source', exact: true })
    await expect(hideSource).toHaveAttribute('aria-expanded', 'true')
    await expect(block).toContainText('"type":"class"')
    await hideSource.click()
    await expect(block.getByRole('button', { name: 'Show source', exact: true })).toHaveAttribute('aria-expanded', 'false')
    await expect(block).not.toContainText('"type":"class"')

    await block.getByRole('button', { name: 'Save SVG', exact: true }).click()
    await expect(block.getByTestId('diagram-markdown-export')).toHaveText('class:svg:image/svg+xml:true')

    await button('Markdown').click()
    await expect(block).toHaveCount(0)
  })
  const width = (await svg.boundingBox())!.width
  await button('Zoom in').press('Enter')
  expect((await svg.boundingBox())!.width).toBeGreaterThan(width)
  await button('SVG').click()
  await expect(stage.locator('output')).toHaveText(new RegExp(`image/svg\\+xml ${Math.ceil(width)}×\\d+`))
  await button('Edit graph').click()
  const item = stage.locator('[data-slot="graph-node"][data-node-id="item"]')
  await item.click()
  await expect(item).toHaveAttribute('aria-current', 'true')
  await item.press('Delete')
  await expect(item).toHaveCount(0)
  await button('PNG').click()
  await expect(stage.locator('output')).toHaveText(/image\/png \d+×\d+/)
  await button('Show notation').click()
  await expect(svg.locator('[data-slot="diagram-node"]')).toHaveCount(1)
  await expect(svg.locator('[data-slot="diagram-edge"]')).toHaveCount(0)
  await expectResponsiveSweep(page, stage)
  expect((await getAudioSpy(page)).oscillatorsStarted).toBe(0)
  assertNoErrors()
})

test('the showcase keeps the explanation, code, prompt and export on the selected example', async ({ page }) => {
  await page.goto('/?view=assemblies#diagram')
  const demo = page.locator('[data-sample="diagram"]')
  const button = (name: string) => demo.getByRole('button', { name, exact: true })
  const code = demo.locator('pre:visible')
  await expect(demo.getByRole('img', { name: 'C4 · Context' })).toBeVisible()
  await button('Next').press('Enter')
  await expect(demo.getByRole('heading', { name: 'Where does an order get stored?' })).toBeVisible()
  await demo.getByRole('button', { name: /Use this example/ }).click()
  await expect(code).toContainText('"type": "c4-container"')
  await demo.getByRole('tab', { name: 'React' }).click()
  await expect(code).toContainText('satisfies DiagramModel')
  await demo.getByRole('tab', { name: 'Codex' }).click()
  await expect(code).toContainText('type "c4-container"')
  await button('Previous diagram').click()
  await expect(code).toContainText('type "c4-context"')
  const download = page.waitForEvent('download')
  await button('Save SVG').click()
  expect((await download).suggestedFilename()).toBe('checkout-c4-context.svg')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(() => demo.locator('svg[data-slot="diagram-notation"]').evaluate(svg =>
    svg.getBoundingClientRect().width <= svg.parentElement!.clientWidth)).toBe(true)
  await expectNoHorizontalOverflow(demo)
})

test.describe('Diagram on touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('zoom and scroll within the diagram', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'diagram', { scheme: 'dark', dir: 'rtl' })
    await stage.getByRole('button', { name: 'Zoom in' }).tap()
    await expect(stage.getByRole('button', { name: 'Reset zoom' })).toHaveText('125%')
    await expectTouchTargets(stage)
    await expectNoHorizontalOverflow(stage)
    assertNoErrors()
  })
})
