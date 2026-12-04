// The same shell routes from the desktop sidebar and the narrow navigation drawer.
import { expect, test } from 'playwright/test'

test('a desktop sidebar link updates the view and browser Back restores it', async ({ page }) => {
  await page.goto('/?view=overview')
  const navigation = page.getByRole('navigation', { name: 'Showcase navigation' })
  await navigation.getByRole('link', { name: 'Components' }).click()
  await expect(page.getByRole('heading', { name: 'Components', level: 1 })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Build with Sigrid', level: 1 })).toBeVisible()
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

test('a keyboard shortcut opens the command palette and a result navigates to its demo', async ({ page }) => {
  await page.goto('/?view=overview')
  await page.getByRole('button', { name: 'Search showcase' }).waitFor()
  await page.keyboard.press('ControlOrMeta+k')

  const palette = page.getByRole('dialog')
  await expect(palette).toBeVisible()
  await page.keyboard.type('GraphCanvas')
  await expect(palette.getByRole('option', { name: /GraphCanvas/ })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(palette).toBeHidden()
  await expect(page.getByRole('heading', { name: 'GraphCanvas', level: 1 })).toBeFocused()
})

test('the chosen scheme survives a section change and a reload', async ({ page }) => {
  await page.goto('/?view=overview&scheme=light')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await page.getByRole('navigation', { name: 'Showcase navigation' }).getByRole('link', { name: 'Components' }).click()
  await expect(page.getByRole('heading', { name: 'Components', level: 1 })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible()
})

test('the typography demo loads the bundled face for titles and reading', async ({ page }) => {
  await page.goto('/?view=foundations#typography')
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
})
