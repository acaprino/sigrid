// The same shell routes from the desktop sidebar and the narrow navigation drawer.
import { expect, test } from 'playwright/test'

test('desktop navigation supports the sidebar, browser Back, keyboard search and the account of a sidebar', async ({ page }) => {
  await page.goto('/?view=overview')
  const navigation = page.getByRole('navigation', { name: 'Showcase navigation' })
  // Showcase outer chrome stays neutral (no Look inspector or global Theme picker); work area stays selectable on web.
  await expect(page.getByRole('button', { name: 'Look', exact: true })).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Theme', exact: true })).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'base')
  await expect(navigation.getByRole('link', { name: 'Components' })).toHaveCSS('user-select', 'none')
  const overviewHeading = page.getByRole('heading', { name: 'Build with Sigrid', level: 1 })
  await expect(overviewHeading).toHaveCSS('user-select', 'text')
  // In a desktop or native shell, the whole frame becomes native-like (non-selectable), keeping text inputs selectable.
  await page.evaluate(() => document.querySelector('[data-slot="app-shell"]')!.setAttribute('data-desktop', ''))
  await expect(overviewHeading).toHaveCSS('user-select', 'none')
  await page.evaluate(() => document.querySelector('[data-slot="app-shell"]')!.removeAttribute('data-desktop'))

  await navigation.getByRole('link', { name: 'Components' }).click()
  await expect(page.getByRole('heading', { name: 'Components', level: 1 })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Build with Sigrid', level: 1 })).toBeVisible()

  await test.step('the flow gallery reconstructs interactive mobile/desktop studies and remembers imports', async () => {
    await navigation.getByRole('link', { name: 'UX flow gallery' }).click()
    await expect(page.getByText(/329 interactive screens across 83 UX flows/)).toBeVisible()
    await expect(page.getByRole('list', { name: 'Gallery results' }).getByRole('listitem')).toHaveCount(12)
    await expect(page.getByRole('list', { name: 'Gallery results' }).getByText(/Stringers teardown|Sigrid example/).first()).toBeVisible()
    await page.getByRole('button', { name: 'Next page', exact: true }).click()
    await expect(page.getByRole('status').filter({ hasText: '13–24 of 329' })).toBeVisible()
    // Platform filter switches cleanly to Desktop flows and back to All
    await page.getByRole('button', { name: 'Desktop', exact: true }).click()
    await expect(page.getByRole('list', { name: 'Gallery results' }).getByText(/Desktop/).first()).toBeVisible()
    await page.getByRole('button', { name: 'All', exact: true }).click()
    const search = page.getByRole('searchbox', { name: 'Search gallery' })
    await search.fill('Choose a top-up')
    await page.getByRole('link', { name: /Choose a top-up/ }).click()
    await expect(page.locator('[data-flow-stage="phone"]')).toBeVisible()
    await page.getByRole('radio', { name: '£50' }).check()
    await page.getByRole('link', { name: 'Next screen' }).click()
    await expect(page.getByRole('heading', { name: 'Transfer preview' })).toBeFocused()
    await expect(page.getByText('£144', { exact: true })).toBeVisible()
    // Peak-End primary commit offers Undo in a toast and disables duplicate commits
    await page.getByRole('button', { name: 'Move money now' }).click()
    await expect(page.getByText('Transfer preview confirmed')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Completed' })).toBeDisabled()
    // Switching live device preview to Desktop preserves stage state, Undo toast, h2 heading, and active sidebar step
    await page.getByRole('button', { name: 'Desktop', exact: true }).click()
    await expect(page.locator('[data-flow-stage="desktop"]')).toBeVisible()
    await expect(page.getByText('Transfer preview confirmed')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Transfer preview', level: 2 })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Monzo navigation' }).getByRole('button', { name: 'Budgets' })).toHaveAttribute('aria-current', 'page')
    await page.getByRole('button', { name: /Undo/ }).click()
    await expect(page.getByText('Transfer preview confirmed')).toBeHidden()
    // Switching destination pot recalculates the preview balance dynamically (£210 + £50 = £260)
    await page.getByRole('navigation', { name: 'Monzo navigation' }).getByRole('button', { name: 'Transfers' }).click()
    await page.getByRole('radio', { name: /Camera fund/ }).check()
    await page.getByRole('navigation', { name: 'Monzo navigation' }).getByRole('button', { name: 'Budgets' }).click()
    await expect(page.getByText('£260', { exact: true })).toBeVisible()
    await page.getByRole('navigation', { name: 'Monzo navigation' }).getByRole('button', { name: 'Activity' }).click()
    await expect(page.getByRole('radio', { name: '£50' })).toBeChecked()
    await page.getByRole('main').getByRole('link', { name: 'UX flow gallery', exact: true }).click()
    await search.fill('luminance distribution')
    await page.getByRole('link', { name: /Luminance distribution/ }).click()
    await expect(page.getByText('Screen 2 of 4')).toBeVisible()
    await page.goBack()
    await expect(search).toHaveValue('luminance distribution')
    // Permission warm-up records consent via the footer CTA and carries it to the final step
    await page.goto('/?view=ux-flows#flow-stepsapp%2F2')
    await page.getByRole('button', { name: 'Allow & continue' }).click()
    await expect(page.getByRole('link', { name: /2\.\s*Enabled/ })).toBeVisible()
    await page.getByRole('button', { name: /Open today’s ring/ }).click()
    await expect(page.getByText('Motion sensor: Allowed')).toBeVisible()
    await page.getByRole('main').getByRole('link', { name: 'UX flow gallery', exact: true }).click()
    await page.getByRole('button', { name: 'Flows', exact: true }).click()
    await search.fill('Capture a task')
    await page.getByRole('link', { name: /Capture a task/ }).click()
    await page.getByRole('button', { name: 'Add a task' }).click()
    await page.getByRole('textbox', { name: 'Task name' }).fill('Water the herbs')
    await page.getByRole('button', { name: 'Save to Today' }).click()
    await expect(page.getByRole('checkbox', { name: 'Water the herbs' })).toBeVisible()
    await page.getByRole('link', { name: 'Back to gallery' }).click()
    await page.getByRole('link', { name: 'Import a flow' }).click()
    await page.getByRole('textbox', { name: 'Study title' }).fill('Reading onboarding')
    const source = page.getByRole('textbox', { name: 'Stringers source' })
    await source.fill('https://example.com/')
    await page.getByRole('textbox', { name: 'Screen sequence' }).fill(
      '| Type | Description |\n| --- | --- |\n| Genre | Reading |\n\n## Screens\n| # | Screen | Copy | CTA |\n| --- | --- | --- | --- |\n| 1 | Goal | Choose a reading goal | Next |\n| 2 | Shelf | Add your first book | |',
    )
    await page.getByRole('button', { name: 'Save to gallery' }).click()
    await expect(source).toHaveAttribute('aria-invalid', 'true')
    await source.fill('https://stringers.io/en/flows/bookly/')
    await page.getByRole('button', { name: 'Save to gallery' }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Shelf', exact: true })).toBeVisible()
    await expect(page.getByText('Add your first book')).toBeVisible()
    await page.goto('/?view=ux-flows#flow-study-wise%2F99')
    await expect(page).toHaveURL(/#flow-study-wise$/)
    await expect(page.getByRole('heading', { name: 'Sending amount' })).toBeVisible()
    // An icon on a solid fill takes the fill's foreground, even when it was given a tone of the page.
    await page.goto('/?view=ux-flows#flow-study-figma%2F3')
    const markIcon = page.locator('[data-slot="toolbar-brand-mark"] svg').first()
    await markIcon.evaluate((svg) => svg.classList.add('text-accent'))
    const [iconColour, markColour] = await markIcon.evaluate((svg) => [getComputedStyle(svg).color, getComputedStyle(svg.closest('[data-slot="toolbar-brand-mark"]')!).color])
    expect(iconColour).toBe(markColour)
    await navigation.getByRole('link', { name: 'Overview' }).click()
  })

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

  // Inside FrameShell, an open Inspector body stays selectable on web and non-selectable under `data-desktop`.
  await page.goto('/?view=layouts#theme-shell')
  const frameSample = page.locator('[data-sample="theme-shell"]')
  const inspectorBody = frameSample.locator('[data-slot="inspector-body"]')
  await expect(inspectorBody).toHaveCSS('user-select', 'text')
  await page.evaluate(() => document.querySelector('[data-sample="theme-shell"] [data-slot="app-shell"]')!.setAttribute('data-desktop', ''))
  await expect(inspectorBody).toHaveCSS('user-select', 'none')

  await test.step('place rows, history and action bars keep focus and selection separate', async () => {
    const example = async (id: string) => {
      await page.evaluate((next) => { location.hash = next }, id)
      const area = page.locator(`[data-showcase-example="${id}"]`)
      await expect(area).toBeVisible()
      return area
    }
    for (const id of ['nav-dock', 'nav-strip']) {
      const area = await example(id)
      const row = area.getByRole('navigation', { name: 'Production folders' })
      const review = row.getByRole('button', { name: /Review/ })
      await review.press('ArrowRight')
      await expect(row.getByRole('button', { name: /Drafts/ })).toBeFocused()
      await expect(review).toHaveAttribute('aria-current', 'page')
      await page.keyboard.press('Enter')
      await expect(area.getByText('Director’s cut')).toBeVisible()
      await page.keyboard.press('End')
      await expect(row.getByRole('button', { name: /Archive/ })).toBeDisabled()
      await page.keyboard.press('Enter')
      await expect(row.getByRole('button', { name: /Drafts/ })).toHaveAttribute('aria-current', 'page')
      await page.keyboard.press('Tab')
      await expect(row.locator('[tabindex="0"]')).toHaveCount(1)
      await page.keyboard.press('Shift+Tab')
      await expect(row.getByRole('button', { name: /Drafts/ })).toBeFocused()
    }

    const trail = await example('breadcrumbs')
    await trail.getByRole('button', { name: 'Parent folders' }).press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: 'Projects' })).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(trail.locator('[aria-current="page"]')).toHaveText('Projects')
    await expect(trail.locator('[aria-current="page"]')).toBeFocused()
    await trail.getByRole('button', { name: 'Files', exact: true }).press('Enter')
    await expect(trail.locator('[aria-current="page"]')).toBeFocused()
    await trail.getByRole('button', { name: 'Back' }).click()
    await expect(trail.locator('[aria-current="page"]')).toHaveText('Projects')
    await trail.getByRole('button', { name: 'Back' }).click()
    await expect(trail.getByText('Poster.pdf')).toBeVisible()

    const actions = await example('toolbar-menu')
    await actions.getByRole('button', { name: 'New', exact: true }).click()
    await expect(actions.getByText('Document 3')).toBeVisible()
    await page.keyboard.press('ArrowRight')
    const formats = actions.getByRole('button', { name: 'Other formats' })
    await expect(formats).toBeFocused()
    await formats.press('ArrowDown')
    await page.getByRole('menuitem', { name: 'Checklist' }).click()
    await expect(actions.getByText('Checklist 4')).toBeVisible()
    await expect(formats).toBeFocused()
    await actions.getByRole('checkbox', { name: 'Allow new documents' }).press('Space')
    await expect(actions.getByRole('button', { name: 'New', exact: true })).toBeDisabled()
    await formats.click()
    await expect(page.getByRole('menuitem', { name: 'Document' })).toBeDisabled()
    await page.getByRole('menuitem', { name: 'Folder' }).click()
    await expect(actions.getByText('Folder 5')).toBeVisible()

    const palette = await example('tool-rail')
    const style = palette.getByRole('button', { name: 'Text style' })
    await style.press('ArrowDown')
    await expect(palette.getByRole('button', { name: 'Bold' })).toBeFocused()
    await page.keyboard.press('End')
    const size = palette.getByRole('button', { name: 'Text size' })
    await expect(size).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(palette.getByRole('button', { name: 'Underline' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Large' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(size).toBeFocused()
    await palette.getByRole('button', { name: 'Bold' }).press('ArrowDown')
    const italic = palette.getByRole('button', { name: 'Italic' })
    await expect(italic).toBeFocused()
    await italic.press('Space')
    await expect(italic).toHaveAttribute('aria-pressed', 'true')

    const ribbon = await example('ribbon')
    await ribbon.getByRole('tab', { name: 'Format' }).press('ArrowRight')
    await expect(ribbon.getByRole('tab', { name: 'Size' })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Tab')
    await expect(ribbon.getByRole('button', { name: 'Reset' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(ribbon.getByRole('button', { name: 'Small' })).toBeFocused()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(ribbon.getByRole('button', { name: 'Large' })).toHaveAttribute('aria-pressed', 'true')

    const selection = await example('selection-toolbar')
    await selection.getByRole('button', { name: 'Pin', exact: true }).click()
    await expect(selection.getByText('Pinned')).toHaveCount(2)
    // Escape on an icon with its hint open belongs to the hint. Use the visible word button.
    await selection.getByRole('button', { name: 'Unpin' }).press('Escape')
    await expect(selection.getByRole('toolbar')).toBeHidden()
    await expect(selection.locator('[data-slot="app-shell-actions"]')).toBeHidden()
    await expect(selection.getByRole('checkbox').first()).toBeFocused()
  })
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

    await page.goto('/?view=layouts#place-switcher')
    const switcher = page.locator('[data-showcase-example="place-switcher"]')
    await switcher.getByRole('button', { name: 'Review' }).tap()
    await page.getByRole('menuitem', { name: 'Library' }).tap()
    await expect(switcher.getByText('Piano theme')).toBeVisible()
    await expect(switcher.getByRole('button', { name: 'Library' })).toBeVisible()

    await page.evaluate(() => { location.hash = 'app-menu' })
    const files = page.locator('[data-showcase-example="app-menu"]')
    await files.getByRole('button', { name: 'File manager' }).tap()
    await page.getByRole('menuitem', { name: 'New', exact: true }).tap()
    await page.getByRole('menuitem', { name: 'Folder' }).tap()
    await expect(files.getByText('Folder 3')).toBeVisible()
    await page.evaluate(() => { location.hash = 'selection-toolbar' })
    const selection = page.locator('[data-showcase-example="selection-toolbar"]')
    const actions = selection.locator('[data-slot="app-shell-actions"]')
    await expect(actions).toBeVisible()
    await selection.getByRole('button', { name: 'Clear selection' }).tap()
    await expect(actions).toBeHidden()
    await selection.getByText('Piano theme').tap()
    await expect(actions).toBeVisible()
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
