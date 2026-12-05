// The same shell routes from the desktop sidebar and the narrow navigation drawer.
import { readFile } from 'node:fs/promises'
import { expect, test } from 'playwright/test'

test('desktop navigation supports the sidebar, browser Back, keyboard search and the account of a sidebar', async ({ page }) => {
  await page.goto('/?view=overview')
  const navigation = page.getByRole('navigation', { name: 'Showcase navigation' })
  await navigation.getByRole('link', { name: 'Components' }).click()
  await expect(page.getByRole('heading', { name: 'Components', level: 1 })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Build with Sigrid', level: 1 })).toBeVisible()

  await page.keyboard.press('ControlOrMeta+k')
  const palette = page.getByRole('dialog')
  await expect(palette).toBeVisible()
  await expect(palette.getByRole('combobox')).toBeFocused()
  const field = palette.locator('label')
  const panelBox = (await palette.boundingBox())!
  const fieldBox = (await field.boundingBox())!
  expect(fieldBox.x).toBeGreaterThan(panelBox.x)
  expect(fieldBox.y).toBeGreaterThan(panelBox.y)
  expect(fieldBox.x + fieldBox.width).toBeLessThan(panelBox.x + panelBox.width)
  await page.setViewportSize({ width: 390, height: 360 })
  await expect.poll(async () => {
    const box = (await palette.boundingBox())!
    return box.y + box.height
  }).toBeLessThan(360)
  await expect(palette.getByRole('combobox')).toBeFocused()
  await page.keyboard.type('GraphCanvas')
  await expect(palette.getByRole('option', { name: /GraphCanvas/ })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(palette).toBeHidden()
  await expect(page.getByRole('heading', { name: 'GraphCanvas', level: 1 })).toBeFocused()

  // The account at the foot of a sidebar is one button as wide as the foot up to the bell, a button of its own beside it
  // that does not open the menu; the name names the account, the second line describes it.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/?view=layouts#sidebar')
  const sample = page.locator('[data-sample="sidebar"]')
  const footer = sample.locator('[data-slot="sidebar-footer"]')
  const account = footer.getByRole('button', { name: 'Ada Lovelace' })
  // The sample's navigation also has a «Notifications» row: the bell is the footer's.
  const notifications = footer.getByRole('button', { name: 'Notifications' })
  const foot = (await footer.boundingBox())!
  const row = (await account.boundingBox())!
  const bell = (await notifications.boundingBox())!
  expect(row.x).toBeCloseTo(foot.x, 0)
  expect(row.x + row.width).toBeLessThanOrEqual(bell.x)
  expect(bell.x + bell.width).toBeCloseTo(foot.x + foot.width, 0)
  await expect(account.getByRole('button', { name: 'Notifications' })).toHaveCount(0)
  await expect(page.locator(`[id="${await account.getAttribute('aria-describedby')}"]`)).toHaveText('ada.lovelace@analytical-engine.example')
  const menu = page.getByRole('menu', { name: 'Ada Lovelace' })
  await notifications.click()
  await expect(menu).toBeHidden()

  // The menu is named by its header's title and described by its lines (Ark alone would name it by its button); the
  // header is not an item.
  await account.click()
  await expect(menu).toBeVisible()
  const title = menu.locator('[data-slot="dropdown-menu-header-title"]')
  await expect(menu).toHaveAttribute('aria-labelledby', (await title.getAttribute('id'))!)
  const lines = (await menu.getAttribute('aria-describedby'))!.split(' ')
  expect(await Promise.all(lines.map((id) => page.locator(`[id="${id}"]`).textContent()))).toEqual(['@ada', 'ada.lovelace@analytical-engine.example'])
  await expect(menu.getByRole('menuitem')).toHaveText(['Profile', 'Settings', 'Sign out'])
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()

  // On the rail the account is its avatar, still named by the name; its second line and its bell are not there.
  await sample.getByRole('button', { name: 'Collapse the sidebar' }).click()
  await expect(account.locator('[data-slot="avatar"]')).toHaveCount(1)
  await expect(sample.getByText('ada.lovelace@analytical-engine.example')).toHaveCount(0)
  await expect(notifications).toHaveCount(0)
})

test.describe('narrow shell', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('the drawer opens the SigridIcons navigator, which finds and copies icons by meaning', async ({ context, page }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/?view=overview')
    const opener = page.getByRole('button', { name: 'Open navigation' })
    await opener.tap()
    const navigation = page.getByRole('navigation', { name: 'Showcase navigation' })
    await navigation.getByRole('link', { name: 'SigridIcons' }).tap()
    await expect(navigation).toBeHidden()
    await expect(page.getByRole('heading', { name: 'SigridIcons', level: 1 })).toBeInViewport()
    await expect(opener).toBeVisible()

    const search = page.getByRole('searchbox', { name: 'Search icons' })
    const results = page.getByRole('region', { name: 'Icon results' })
    const first = results.getByRole('listitem').first()
    await expect(results.getByRole('listitem')).toHaveCount(24)
    const firstBox = (await first.boundingBox())!
    const secondBox = (await results.getByRole('listitem').nth(1).boundingBox())!
    expect(secondBox.y).toBe(firstBox.y)
    const next = page.getByRole('button', { name: 'Next results' })
    const nextStart = (await next.boundingBox())!
    await next.tap()
    await expect(page.getByRole('button', { name: 'Previous results' })).toBeEnabled()
    await expect(page.getByText(/^25–48 of/)).toBeVisible()
    const nextEnd = (await next.boundingBox())!
    expect(nextEnd.x).toBeCloseTo(nextStart.x)
    expect(nextEnd.y).toBeCloseTo(nextStart.y)

    await search.fill('home')
    const reactResults = results.getByRole('list', { name: 'React icons' })
    const svgResults = results.getByRole('list', { name: 'SVG files' })
    await expect(reactResults.getByRole('button', { name: 'Copy home name', exact: true })).toBeVisible()
    await expect(svgResults.getByRole('button', { name: 'Copy home SVG', exact: true })).toBeVisible()

    await search.fill('prova di pagamento')
    await expect(first).toHaveText('receipt')
    const receipt = first.locator('[data-icon="receipt"] svg')
    await expect(receipt).toHaveCSS('width', '96px')
    await expect(receipt).toHaveCSS('stroke-width', '2px')
    await page.getByRole('button', { name: 'Copy receipt name' }).tap()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('receipt')

    await search.fill('sofà')
    await page.getByRole('button', { name: 'React icons' }).tap()
    await expect(page.getByText('No icons found')).toBeVisible()
    await page.getByRole('button', { name: 'SVG files' }).tap()
    await expect(first).toHaveText('sofa')
    const sofa = first.locator('[data-icon-preview] > span')
    await expect(sofa).toHaveCSS('width', '96px')
    await page.getByRole('button', { name: 'Copy sofa SVG' }).tap()
    const sofaSvg = await readFile(new URL('../../src/internal/SigridIcons/outline/sofa.svg', import.meta.url), 'utf8')
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(sofaSvg.replaceAll('\r\n', '\n'))
    await page.evaluate(() => {
      Object.defineProperty(navigator.clipboard, 'writeText', {
        value: async () => { throw new DOMException('Clipboard denied', 'NotAllowedError') },
      })
    })
    const copySofa = page.getByRole('button', { name: 'Copy sofa SVG' })
    await copySofa.tap()
    await expect(page.locator('[data-slot="tooltip-content"]').filter({ hasText: 'Could not copy' })).toBeVisible()
    await expect(copySofa.locator('[data-icon="alert"]')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })
})

test('the chosen scheme survives a section change and a reload', async ({ page }) => {
  await page.goto('/?view=overview&scheme=light')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await page.getByRole('navigation', { name: 'Showcase navigation' }).getByRole('link', { name: 'Components' }).click()
  await expect(page.getByRole('heading', { name: 'Components', level: 1 })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible()
})

test('typography uses the bundled face and pairs the navigation label with the standard icon', async ({ page }) => {
  await page.goto('/?view=guidelines#guidelines-form')
  await page.getByRole('link', { name: 'See the icon and label pairing in Typography' }).click()
  const title = page.getByRole('heading', { name: 'Typography', level: 1 })
  const prose = page.getByText(/^Keep the project’s shared plans and decisions/)
  await expect(title).toHaveCSS('font-family', /^"Instrument Sans"/)
  await expect(title).toHaveCSS('font-weight', '500')
  await expect(page.getByRole('heading', { name: 'Interface', level: 2 })).toHaveCSS('font-weight', '500')
  await expect(prose).toHaveCSS('font-weight', '400')
  await expect(prose).toHaveCSS('line-height', '28px')

  const faces = await page.evaluate(async () => Promise.all([
    document.fonts.load('500 24px "Instrument Sans"', 'Typography'),
    document.fonts.load('italic 400 16px "Instrument Sans"', 'Release notes'),
  ]).then(groups => groups.map(group => group.map(face => face.status))))
  expect(faces).toEqual([['loaded'], ['loaded']])

  const places = page.getByRole('navigation', { name: 'Icon and label pairing' })
  const settings = places.getByRole('button', { name: 'Settings' })
  await settings.click()
  await expect(settings).toHaveAttribute('aria-current', 'page')
  await expect(settings).toHaveCSS('font-weight', '500')
  await expect(settings).toHaveCSS('font-size', '14px')

  const icon = settings.locator('svg')
  await expect(icon).toHaveCSS('width', '16px')
  await expect(icon).toHaveCSS('stroke-width', '1.5px')
  await expect(icon.locator('path').first()).toHaveCSS('vector-effect', 'non-scaling-stroke')

  await page.getByRole('button', { name: 'IBM Plex Sans', exact: true }).click()
  await page.getByRole('button', { name: '2 px', exact: true }).click()
  await expect(settings).toHaveCSS('font-family', /^"IBM Plex Sans"/)
  await expect(icon).toHaveCSS('stroke-width', '2px')
  await expect(title).toHaveCSS('font-family', /^"Instrument Sans"/)
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(icon).toHaveCSS('stroke-width', '2px')
  await page.getByRole('button', { name: '1.5 px', exact: true }).click()
  await expect(icon).toHaveCSS('stroke-width', '1.5px')
})
