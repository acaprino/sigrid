// The same shell routes from the desktop sidebar and the narrow navigation drawer.
import { expect, test } from 'playwright/test'

test('desktop navigation supports the sidebar, browser Back and keyboard search', async ({ page }) => {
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
})

test.describe('narrow shell', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('a touch selection navigates and dismisses the drawer', async ({ page }) => {
    await page.goto('/?view=overview')
    const opener = page.getByRole('button', { name: 'Open navigation' })
    await opener.tap()
    const navigation = page.getByRole('navigation', { name: 'Showcase navigation' })
    await navigation.getByRole('link', { name: 'Components' }).tap()
    await expect(navigation).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Components', level: 1 })).toBeInViewport()
    await expect(opener).toBeVisible()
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
})
