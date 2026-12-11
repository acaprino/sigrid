// The same shell routes from the desktop sidebar and the narrow navigation drawer.
import { expect, test } from 'playwright/test'

test('desktop navigation supports the sidebar, browser Back, keyboard search and the account of a sidebar', async ({ page }) => {
  await page.goto('/?view=overview')
  const navigation = page.getByRole('navigation', { name: 'Showcase navigation' })
  // On the web, chrome stays unselectable while the work area and inspector body stay selectable.
  await expect(navigation.getByRole('link', { name: 'Components' })).toHaveCSS('user-select', 'none')
  const overviewHeading = page.getByRole('heading', { name: 'Build with Sigrid', level: 1 })
  await expect(overviewHeading).toHaveCSS('user-select', 'text')
  await page.getByRole('button', { name: 'Look' }).click()
  const inspectorBody = page.locator('[data-slot="inspector-body"]')
  await expect(inspectorBody).toHaveCSS('user-select', 'text')
  // In a desktop or native shell, the whole frame becomes native-like (non-selectable), keeping text inputs selectable.
  await page.evaluate(() => document.querySelector('[data-slot="app-shell"]')!.setAttribute('data-desktop', ''))
  await expect(overviewHeading).toHaveCSS('user-select', 'none')
  await expect(inspectorBody).toHaveCSS('user-select', 'none')
  await page.evaluate(() => document.querySelector('[data-slot="app-shell"]')!.removeAttribute('data-desktop'))
  await page.getByRole('button', { name: 'Look' }).click()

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

  test('the drawer opens the Icons navigator, which finds and copies icons by meaning', async ({ context, page }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/?view=overview')
    const opener = page.getByRole('button', { name: 'Open navigation' })
    await opener.tap()
    const navigation = page.getByRole('navigation', { name: 'Showcase navigation' })
    await navigation.getByRole('link', { name: 'Icons' }).tap()
    await expect(navigation).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Icons', level: 1 })).toBeInViewport()
    await expect(opener).toBeVisible()

    const search = page.getByRole('searchbox', { name: 'Search icons' })
    const results = page.getByRole('region', { name: 'Icon results' })
    const first = results.getByRole('listitem').first()
    await expect(results.getByRole('listitem')).toHaveCount(96)
    const firstBox = (await first.boundingBox())!
    const secondBox = (await results.getByRole('listitem').nth(1).boundingBox())!
    expect(secondBox.y).toBe(firstBox.y)
    // Progressive scroll loading replaces pagination: scrolling to the sentinel appends the next batch.
    await page.locator('[data-icon-progress]').scrollIntoViewIfNeeded()
    await expect.poll(() => results.getByRole('listitem').count()).toBeGreaterThan(96)

    await search.fill('home')
    const reactResults = results.getByRole('list', { name: 'React icons' })
    await expect(reactResults.getByRole('button', { name: 'Copy home name', exact: true })).toBeVisible()

    await search.fill('prova di pagamento')
    await expect(first).toContainText('receipt')
    const receipt = first.locator('[data-icon="receipt"] svg')
    await expect(receipt).toHaveCSS('width', '24px')
    await page.getByRole('button', { name: 'Copy receipt name' }).tap()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('receipt')
    await expect(page.getByRole('region', { name: 'Selected icon' })).toBeVisible()

    await page.getByRole('button', { name: 'Neo-Tokyo' }).tap()
    await expect(page.getByText("import { NEOTOKYO_ICONS } from '@acaprino/sigrid/icons-neotokyo'")).toBeVisible()

    await page.evaluate(() => {
      Object.defineProperty(navigator.clipboard, 'writeText', {
        value: async () => { throw new DOMException('Clipboard denied', 'NotAllowedError') },
      })
    })
    const copyReceipt = page.getByRole('button', { name: 'Copy receipt name' })
    await copyReceipt.tap()
    await expect(copyReceipt).toContainText('Could not copy')
    await expect(copyReceipt.locator('[data-icon="alert"]')).toBeVisible()

    await search.fill('xyzzynonexistent')
    await expect(page.getByText('No icons found')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })
})

test('the chosen scheme survives a section change and a reload', async ({ page }) => {
  await page.goto('/?view=overview&scheme=light')
  await page.keyboard.press('ControlOrMeta+k')
  await page.getByRole('dialog').getByRole('option', { name: /Dark theme/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')
  await expect(page).not.toHaveURL(/scheme=/)
  await page.getByRole('navigation', { name: 'Showcase navigation' }).getByRole('link', { name: 'Components' }).click()
  await expect(page.getByRole('heading', { name: 'Components', level: 1 })).toBeVisible()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')
})

test('typography uses the bundled face and pairs the navigation label with the standard icon', async ({ page }) => {
  await page.goto('/?view=guidelines#guidelines-form')
  await page.getByRole('link', { name: 'See the icon and label pairing in Typography' }).click()
  const title = page.getByRole('heading', { name: 'Typography', level: 1 })
  const prose = page.getByText(/^Keep the project’s shared plans and decisions/)
  await expect(title).toHaveCSS('font-family', /^"Instrument Sans"/)
  await expect(title).toHaveCSS('font-weight', '600')
  await expect(page.getByRole('heading', { name: 'Interface', level: 2 })).toHaveCSS('font-weight', '600')
  await expect(prose).toHaveCSS('font-weight', '400')
  await expect(prose).toHaveCSS('line-height', '28px')
  await expect(prose).toHaveCSS('user-select', 'text')
  const field = page.locator('input[value="Field notes"]')
  const mono = page.getByText('git diff notes.md')
  // Even under a native host or desktop AppShell, text-bearing components (Prose, inputs, data-selectable) stay
  // selectable while generic shell text becomes non-selectable.
  await page.evaluate(() => document.documentElement.setAttribute('data-native-host', ''))
  await expect(title).toHaveCSS('user-select', 'none')
  await expect(prose).toHaveCSS('user-select', 'text')
  await expect(field).toHaveCSS('user-select', 'text')
  await expect(mono).toHaveCSS('user-select', 'text')
  await page.evaluate(() => document.documentElement.removeAttribute('data-native-host'))
  // Explicit opt-out (`data-selectable="false"`) and checkbox/radio control labels stay non-selectable on the web.
  await expect(title).toHaveCSS('user-select', 'text')
  await page.evaluate(() => {
    const h = document.querySelector('h1')!
    h.setAttribute('data-selectable', 'false')
    const cb = document.createElement('label')
    cb.dataset.scope = 'checkbox'
    cb.id = 'test-checkbox-label'
    cb.textContent = 'Check'
    h.parentElement!.append(cb)
  })
  await expect(title).toHaveCSS('user-select', 'none')
  await expect(page.locator('#test-checkbox-label')).toHaveCSS('user-select', 'none')
  await page.evaluate(() => {
    document.querySelector('h1')!.removeAttribute('data-selectable')
    document.querySelector('#test-checkbox-label')!.remove()
  })

  const faces = await page.evaluate(async () => Promise.all([
    document.fonts.load('600 24px "Instrument Sans"', 'Typography'),
    document.fonts.load('italic 400 16px "Instrument Sans"', 'Release notes'),
  ]).then(groups => groups.map(group => group.map(face => face.status))))
  expect(faces).toEqual([['loaded'], ['loaded']])

  const places = page.getByRole('navigation', { name: 'Icon and label pairing' })
  const settings = places.getByRole('button', { name: 'Settings' })
  await settings.click()
  await expect(settings).toHaveAttribute('aria-current', 'page')
  await expect(settings).toHaveCSS('font-weight', '500')
  await expect(settings).toHaveCSS('font-size', '14px')
  await expect(settings).toHaveCSS('user-select', 'none')

  const icon = settings.locator('svg')
  await expect(icon).toHaveCSS('width', '16px')
  await expect(icon).toHaveCSS('stroke-width', '1.5px')
  await expect(icon.locator('path').first()).toHaveCSS('vector-effect', 'non-scaling-stroke')

  await page.getByRole('button', { name: 'IBM Plex Sans', exact: true }).click()
  await page.getByRole('button', { name: '2 px', exact: true }).click()
  await expect(settings).toHaveCSS('font-family', /^"IBM Plex Sans"/)
  await expect(icon).toHaveCSS('stroke-width', '2px')
  await expect(title).toHaveCSS('font-family', /^"Instrument Sans"/)
  await page.keyboard.press('ControlOrMeta+k')
  await page.getByRole('dialog').getByRole('option', { name: /Dark theme/ }).click()
  await expect(icon).toHaveCSS('stroke-width', '2px')
  await page.getByRole('button', { name: '1.5 px', exact: true }).click()
  await expect(icon).toHaveCSS('stroke-width', '1.5px')
})
