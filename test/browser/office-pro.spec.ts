// Exercise Relay as a working example across size, input and theme changes.
import { expect, test, type Page } from 'playwright/test'
import { auditPage } from '../../bin/page-audit.mjs'
import { waitFrames } from './helpers/component-contract'

async function openRelay(page: Page, device = 'desktop') {
  await page.goto('/theme-bench.html?theme=office-pro&app=office-pro&animated=0&device=' + device)
  const stage = page.locator('[data-stage-id="bench"]')
  await expect(stage.getByRole('tab', { name: 'Service heartbeat' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return stage
}

async function audit(page: Page, touch = false) {
  await waitFrames(page, 3)
  const { findings } = await page.evaluate(auditPage, { touch })
  expect(findings.filter((finding) => !finding.known)).toEqual([])
}

test('Workbench keeps the same request through filtering, tab switches, resizing and theme changes', async ({ page }) => {
  await page.setViewportSize({ width: 1296, height: 884 })
  const stage = await openRelay(page)
  const rail = stage.locator('[data-slot="rail"]')
  const sidebar = stage.locator('[data-slot="sidebar"]')
  const title = stage.locator('[data-slot="title-bar"]')
  const key = stage.getByLabel('Binding key', { exact: true })
  const results = stage.getByRole('region', { name: 'Messages' })
  await expect(title.getByRole('tab', { name: 'Service heartbeat' })).toBeVisible()
  expect((await sidebar.boundingBox())!.y).toBe((await title.boundingBox())!.y)
  expect((await sidebar.boundingBox())!.width).toBe(280)
  await expect(stage.locator('[data-slot="tree-name"]').first()).toHaveCSS('font-size', '13px')
  await expect(stage.locator('[data-icon-empty]')).toHaveCount(0)
  await audit(page)
  await key.fill('order.created')
  await stage.getByPlaceholder('Filter requests').fill('dispatch')
  await sidebar.getByText('Dispatch update').click()
  await expect(key).toHaveValue('order.sent')
  await title.getByRole('tab', { name: 'Service heartbeat' }).click()
  await expect(key).toHaveValue('order.created')
  await title.getByRole('button', { expanded: true }).first().click()
  await expect(sidebar).toBeHidden()
  await expect(rail).toBeVisible()
  await key.press('Control+Enter')
  await expect(results).toContainText('No matching messages')
  await key.fill('service.pulse')
  await stage.getByRole('button', { name: 'Consume', exact: true }).last().click()
  await expect(results).toContainText('service.pulse')
  await stage.getByRole('separator', { name: 'Resize editor' }).press('ArrowDown')
  await stage.getByRole('button', { name: 'Switch to dark scheme' }).click()
  await expect(stage).toHaveAttribute('data-scheme', 'dark')
  await expect(results).toContainText('service.pulse')
  await audit(page)
  await page.getByLabel('Theme', { exact: true }).click()
  await page.getByRole('option', { name: /Ashfall/ }).click()
  await expect(stage).toHaveAttribute('data-theme', 'ashfall')
  await expect(title.getByRole('tab', { name: 'Service heartbeat' })).toBeVisible()
  await expect(results).toContainText('service.pulse')
})

test('A short Workbench switches panes and retains the draft when the divider returns', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 490 })
  const stage = await openRelay(page)
  const editor = stage.getByRole('region', { name: 'Request editor' })
  const divider = stage.getByRole('separator', { name: 'Resize editor' })
  const exchange = editor.getByRole('textbox', { name: 'Exchange' })
  await expect(divider).toBeHidden()
  await exchange.fill('offline')
  await exchange.press('Control+Enter')
  await expect(editor).toBeHidden()
  await expect(stage.getByRole('region', { name: 'Messages' })).toContainText('Source unavailable')
  await stage.getByText('Editor', { exact: true }).click()
  await expect(exchange).toHaveValue('offline')
  await page.setViewportSize({ width: 1296, height: 884 })
  await expect(divider).toBeVisible()
  await stage.getByRole('button', { name: 'Undo last edit' }).click()
  await expect(exchange).toHaveValue('system')
  await audit(page)
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await waitFrames(page, 4)
  const brand = stage.getByText('Relay', { exact: true })
  expect(await brand.evaluate((el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))).toBeLessThan(1.5)
  // Scale just the type. The bench toolbar sits outside Relay and density padding stays in pixels.
  const { findings } = await page.evaluate(auditPage, {
    ignore: [{ selector: '[aria-label="Theme bench"]' }], rules: { spacing: 'off' as const },
  })
  expect(findings.filter((finding) => !finding.known)).toEqual([])
  await expect(stage.getByText('to run this request', { exact: false })).toBeInViewport()
})

test('Relay keeps focus on visible sections and opens the current request from Find', async ({ page }) => {
  const stage = await openRelay(page)
  await stage.getByRole('button', { name: 'New request tab' }).click()
  await stage.getByRole('button', { name: 'Browse keys' }).press('Enter')
  await expect(stage.getByRole('tab', { name: 'Routing keys' })).toBeFocused()
  await stage.getByText('order.sent', { exact: true }).click()
  await expect(stage.getByRole('tab', { name: 'Source' })).toBeFocused()
  await expect(stage.getByLabel('Binding key', { exact: true })).toHaveValue('order.sent')
  await page.keyboard.press('Control+k')
  const dialog = page.getByRole('dialog', { name: 'Find request' })
  await dialog.getByText('Request 5', { exact: true }).click()
  await expect(dialog).toBeHidden()
  await stage.getByRole('tab', { name: 'Service heartbeat' }).click()
  await expect(stage.getByLabel('Binding key', { exact: true })).toHaveValue('service.pulse')
})

test('Relay opens local requests on a phone and reselecting a request dismisses the drawer', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 430, height: 844 }, hasTouch: true })
  try {
    const stage = await openRelay(page, 'phone')
    await audit(page, true)
    await stage.getByRole('button', { name: 'Browse requests' }).tap()
    await page.getByRole('dialog').getByRole('treeitem', { name: 'Order received' }).tap()
    await expect(stage.getByRole('tab', { name: 'Order received' })).toBeVisible()
    await expect(stage.getByLabel('Binding key', { exact: true })).toHaveValue('order.created')
    await stage.getByRole('button', { name: 'Consume', exact: true }).last().tap()
    await expect(stage.getByRole('region', { name: 'Messages' })).toContainText('order.created')
    await stage.getByRole('button', { name: 'Browse requests' }).tap()
    await page.getByRole('dialog').getByRole('treeitem', { name: 'Order received' }).tap()
    await expect(page.getByRole('dialog')).toBeHidden()
  } finally {
    await page.close()
  }
})
