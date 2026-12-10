// Product-like flows across the two-tier showcase: persistent top Direction selector on Tier 1,
// flagship multi-place direction apps on Tier 2, Undo feedback, Wizard continuity, and R14 frame stability.
import { expect, test } from 'playwright/test'

test('action feedback supports Undo and an honest save retry', async ({ page }) => {
  await test.step('undo restores the completed task to the same list in Daodan Studio (Dreamdiver)', async () => {
    await page.goto('/?view=direction-dreamdiver')
    const app = page.getByRole('group', { name: 'Daodan Studio live preview' })
    const task = 'Send the kitchen measurements'
    const row = app.getByRole('list', { name: 'Other due tasks' }).getByRole('button', { name: new RegExp(task) })
    await expect(row).toBeVisible()
    // Heading, FocusCard edge, ItemGroup and ItemRow share aligned margins inside the page.
    const edges = await app.evaluate((node) => {
      const xOf = (sel: string) => Math.round(node.querySelector(sel)!.getBoundingClientRect().x)
      return {
        heading: xOf('main [data-slot="heading"]'),
        focusCard: xOf('[data-slot="focus-card"]'),
        focusTitle: xOf('[data-slot="focus-card-title"]'),
        focusAction: xOf('[data-slot="focus-card-actions"] button'),
      }
    })
    expect(Math.abs(edges.focusCard - edges.heading)).toBeLessThanOrEqual(1)
    expect(Math.abs(edges.focusAction - edges.focusTitle)).toBeLessThanOrEqual(1)
    await app.getByRole('checkbox', { name: `Complete “${task}”` }).press('Space')
    await expect(row).toBeHidden()
    const notice = app.getByRole('status', { name: 'Notices' })
    await expect(notice).toContainText(task)
    await notice.getByRole('button', { name: 'Undo' }).click()
    await expect(row).toBeVisible()
  })

  await test.step('a notice in the Phazly phone preview stays inside the frame and supports Undo', async () => {
    await page.goto('/?view=direction-kinetic')
    const phazly = page.getByRole('group', { name: 'Phazly live preview' })
    await expect(phazly).toContainText('2 di 4 registrati')
    await phazly.getByRole('button', { name: 'Registra pasto' }).click()
    await expect(phazly).toContainText('3 di 4 registrati')
    const notice = phazly.getByRole('status', { name: 'Notifiche' })
    const card = notice.locator('[data-part="root"]').first()
    await expect(card).toContainText('Registrato «Pranzo»')
    const frame = (await phazly.locator('[data-sample="direction-stage"]').boundingBox())!
    const toast = (await card.boundingBox())!
    expect(toast.x).toBeGreaterThanOrEqual(frame.x)
    expect(toast.x + toast.width).toBeLessThanOrEqual(frame.x + frame.width)
    await notice.getByRole('button', { name: 'Annulla' }).click()
    await expect(phazly).toContainText('2 di 4 registrati')
  })

  await test.step('a failed save can be retried without losing newer edits', async () => {
    await page.goto('/?view=components#save-status')
    const example = page.locator('#save-status')
    const title = example.getByRole('textbox', { name: 'Document title' })
    const status = example.locator('[data-slot="save-status"]').getByRole('status')
    await title.fill('Quarterly plan')
    await example.getByRole('button', { name: 'Simulate save error' }).click()
    await expect(status).toHaveText('Could not save')
    await expect(title).toHaveValue('Quarterly plan')

    await page.clock.install()
    await page.evaluate(() => {
      const setItem = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key === 'sigrid.showcase.save-example') {
          Storage.prototype.setItem = setItem
          throw new Error('Temporary storage failure')
        }
        setItem.call(this, key, value)
      }
    })
    const retry = example.getByRole('button', { name: 'Retry' })
    await retry.press('Enter')
    await expect(status).toHaveText('Saving…')
    await expect(retry).toBeFocused()
    await page.clock.runFor(450)
    await expect(status).toHaveText('Could not save')
    await expect(retry).toBeFocused()

    await retry.press('Enter')
    await expect(status).toHaveText('Saving…')
    await title.fill('Updated quarterly plan')
    await page.clock.runFor(450)
    await expect(status).toHaveText('Unsaved changes')
    await expect(title).toHaveValue('Updated quarterly plan')
    await expect(title).toBeFocused()

    await example.getByRole('button', { name: 'Save', exact: true }).click()
    await page.clock.runFor(450)
    await expect(status).toHaveText('Saved')
    await page.reload()
    await expect(title).toHaveValue('Updated quarterly plan')
  })
})

test('persistent top direction picker dresses Tier 1 parts in place and Venti Wizard preserves answers on Back', async ({ page }) => {
  await page.goto('/?view=primitives#button')
  await expect(page.getByRole('heading', { name: 'Button', level: 1 })).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-direction')

  const picker = page.getByRole('combobox', { name: 'Style direction' })
  await picker.click()
  await page.getByRole('option', { name: /^Neo-Tokyo/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-direction', 'neotokyo')
  await expect(page.getByRole('heading', { name: 'Button', level: 1 })).toBeVisible()
  expect(page.url()).toContain('direction=neotokyo')

  await picker.click()
  await page.getByRole('option', { name: /^Base/ }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-direction')

  await page.goto('/?view=direction-clean&direction=neotokyo')
  await expect(page.locator('html')).not.toHaveAttribute('data-direction')
  const app = page.getByRole('group', { name: 'Venti Workspace live preview' })
  await app.getByRole('button', { name: 'Impostazioni' }).click()
  const name = app.getByRole('textbox', { name: 'Nome reparto' })
  await name.fill('Harbor Studio')
  await app.getByRole('button', { name: 'Avanti' }).click()
  await app.getByRole('button', { name: 'Indietro', exact: true }).click()
  await expect(name).toHaveValue('Harbor Studio')
  await app.getByRole('button', { name: 'Avanti' }).click()
  await app.getByRole('button', { name: 'Attiva reparto' }).click()
  await expect(app.getByRole('status', { name: 'Notifiche' })).toContainText('Harbor Studio')
})

test.describe('phone flagship & R14 stability', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('direction-lab redirect, narrow BottomTabs labels, PillBar, and R14 still-frame checks pass', async ({ page }) => {
    test.setTimeout(90_000)

    await page.goto('/direction-lab.html?mode=neotokyo')
    await expect(page).toHaveURL(/view=direction-neotokyo/)
    await expect(page.getByRole('heading', { name: /Neo-Tokyo · Relay HUD/, level: 1 })).toBeVisible()

    // The same four reference screens stand on every direction's page, each in the direction's own narrow layout:
    // under Dreamdiver, PageHead + BottomTabs with icons visible and labels untruncated.
    await page.goto('/?view=direction-dreamdiver')
    const phones = page.getByRole('group', { name: 'Dreamdiver phone reference screens' })
    await expect(phones.locator('[data-head="page"]')).toHaveText(['Today', 'Tasks', 'Projects', 'Settings'])
    const phoneFrame = phones.getByRole('group', { name: /^Today/ })
    await expect(phoneFrame.locator('[data-head="page"]')).toBeVisible()
    const bottomTabs = phoneFrame.locator('[data-slot="bottom-tabs"]')
    await expect(bottomTabs).toBeVisible()
    const tabs = await bottomTabs.evaluate((node) =>
      [...node.querySelectorAll<HTMLElement>('[data-slot="toolbar-tab"]')].map((button) => {
        const label = button.querySelector<HTMLElement>('[data-slot="steady-label"]') ?? button
        const svg = button.querySelector<SVGElement>('svg')!
        return {
          text: label.textContent?.trim(),
          truncated: label.scrollWidth > label.clientWidth + 1,
          iconVisible: getComputedStyle(svg).display !== 'none' && svg.getBoundingClientRect().width > 0,
        }
      }),
    )
    expect(tabs.every((t) => !t.truncated && t.iconVisible)).toBe(true)

    // PillBar at 390px keeps every icon visible and all destination labels untruncated.
    await page.goto('/?view=layouts#pill-bar')
    const pillBar = page.locator('[data-slot="pill-bar"]').first()
    await expect(pillBar).toBeVisible()
    const pills = await pillBar.evaluate((node) =>
      [...node.querySelectorAll<HTMLElement>('[data-slot="pill-bar-item"]')].map((button) => {
        const label = button.querySelector<HTMLElement>('[data-slot="pill-bar-label"]')!
        const svg = button.querySelector<SVGElement>('svg')!
        return {
          text: label.textContent?.trim(),
          truncated: label.scrollWidth > label.clientWidth + 1,
          iconVisible: getComputedStyle(svg).display !== 'none' && svg.getBoundingClientRect().width > 0,
        }
      }),
    )
    expect(pills.every((p) => !p.truncated && p.iconVisible)).toBe(true)

    // The two slides of the ADHD chapter measure the same on the page: the frame that moves and the one that holds.
    await page.goto('/?view=adhd-flows#adhd-still-frame')
    const shift = page.locator('[data-slot="still-frame-shift"]')
    await expect(shift).toHaveAttribute('data-shift', '0')
    const stage = page.locator('[data-slot="still-frame"]')
    await stage.getByRole('button', { name: 'Health', exact: true }).tap()
    await stage.getByRole('button', { name: 'Search', exact: true }).tap()
    await stage.getByRole('checkbox', { name: 'Complete: Book the eye test' }).press('Space')
    await expect(shift).toHaveAttribute('data-shift', '0')
    await page.getByRole('button', { name: 'Moves', exact: true }).tap()
    await stage.getByRole('button', { name: 'Search', exact: true }).tap()
    await expect(shift).not.toHaveAttribute('data-shift', '0')
    await page.goto('/?view=adhd-flows#adhd-glance-list')
    const heights = page.locator('[data-slot="glance-list-heights"]')
    await expect(heights).toHaveAttribute('data-heights', /^\d+$/)
    await page.getByRole('button', { name: 'Before', exact: true }).tap()
    await expect(heights).toHaveAttribute('data-heights', /^\d+( \d+)+$/)
  })
})
