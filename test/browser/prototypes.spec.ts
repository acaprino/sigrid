// Product-like flows that cross Sigrid's commands, forms, feedback and navigation.
import { expect, test } from 'playwright/test'

test('action feedback supports Undo and an honest save retry', async ({ page }) => {
  await test.step('undo restores the completed task to the same list', async () => {
    await page.goto('/?view=prototypes&device=desktop#examples-daylist')
    const app = page.getByRole('group', { name: 'Daylist live preview' })
    const task = 'Send the kitchen measurements'
    const row = app.getByRole('list', { name: 'Other due tasks' }).getByRole('button', { name: new RegExp(task) })
    await expect(row).toBeVisible()
    // Heading, FocusCard edge, flush ItemGroup icon and flush ItemRow checkbox share one leading margin.
    const edges = await app.evaluate((node) => {
      const xOf = (sel: string) => Math.round(node.querySelector(sel)!.getBoundingClientRect().x)
      return {
        heading: xOf('main [data-slot="heading"]'),
        focusCard: xOf('[data-slot="focus-card"]'),
        groupIcon: xOf('[data-slot="item-group-icon"]'),
        checkbox: xOf('[data-slot="item-row-control"] [data-slot="checkbox-control"]'),
        focusTitle: xOf('[data-slot="focus-card-title"]'),
        focusAction: xOf('[data-slot="focus-card-actions"] button'),
      }
    })
    expect(Math.abs(edges.focusCard - edges.heading)).toBeLessThanOrEqual(1)
    expect(Math.abs(edges.groupIcon - edges.heading)).toBeLessThanOrEqual(1)
    expect(Math.abs(edges.checkbox - edges.heading)).toBeLessThanOrEqual(1)
    expect(Math.abs(edges.focusAction - edges.focusTitle)).toBeLessThanOrEqual(1)
    await app.getByRole('checkbox', { name: `Complete “${task}”` }).press('Space')
    await expect(row).toBeHidden()
    const notice = app.getByRole('status', { name: 'Notices' })
    await expect(notice).toContainText(task)
    await notice.getByRole('button', { name: 'Undo' }).click()
    await expect(row).toBeVisible()
  })

  await test.step('a notice in a phone preview stays inside the frame and above the bottom tabs', async () => {
    await page.goto('/?view=prototypes&device=phone#examples-plate')
    const plate = page.getByRole('group', { name: 'Plate live preview' })
    await plate.getByRole('button', { name: 'Log meal' }).click()
    const notice = plate.getByRole('status', { name: 'Notices' })
    const card = notice.locator('[data-part="root"]').first()
    await expect(card).toContainText('Logged «Lunch»')
    const frame = (await plate.locator('[data-sample="example"]').boundingBox())!
    const tabs = (await plate.locator('[data-slot="bottom-tabs"]').boundingBox())!
    const toast = (await card.boundingBox())!
    expect(toast.x).toBeGreaterThanOrEqual(frame.x + 12)
    expect(toast.x + toast.width).toBeLessThanOrEqual(frame.x + frame.width - 12)
    expect(toast.y + toast.height).toBeLessThanOrEqual(tabs.y - 8)
    await notice.getByRole('button', { name: 'Undo' }).click()
    await expect(plate).toContainText('1 of 4 logged')
    await notice.getByRole('button', { name: 'Close the notice: Logged «Lunch»' }).click()
    await expect(card).toBeHidden()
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

test('onboarding preserves an answer when stepping back and creates the workspace', async ({ page }) => {
  await page.goto('/?view=prototypes#examples-field-studio')
  const app = page.getByRole('group', { name: 'Field Studio live preview' })
  await app.getByRole('button', { name: /demo account/i }).click()
  const name = app.getByRole('textbox', { name: 'Workspace name' })
  await name.fill('Harbor Studio')
  await name.press('Enter')
  await expect(app.getByRole('heading', { name: 'Choose a plan' })).toBeFocused()
  await app.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(name).toHaveValue('Harbor Studio')
  await name.press('Enter')
  await app.getByRole('button', { name: 'Continue' }).click()
  await app.getByRole('button', { name: 'Create workspace' }).click()
  await expect(app.getByRole('heading', { name: 'Your workspace is ready' })).toBeFocused()
  await app.getByRole('button', { name: 'Open workspace' }).click()
  await expect(app.getByRole('heading', { name: 'Harbor Studio' })).toBeFocused()
})

test.describe('phone prototype', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('cancelling a payment leaves the bill open and confirming it creates a receipt', async ({ page }) => {
    // Three apps and two slides in one case: it needs more than the default time.
    test.setTimeout(90_000)
    await page.goto('/?view=prototypes&device=phone#examples-pocket-ledger')
    const app = page.getByRole('group', { name: 'Pocket Ledger live preview' })
    await app.getByRole('button', { name: 'Pay', exact: true }).tap()
    await app.getByRole('button', { name: 'Review payment' }).tap()
    const review = app.getByRole('region', { name: 'Payment details' })
    const fields = ['Payee', 'Amount', 'Reference']
    const values = ['Northstar Energy', '€64.00', 'NE-4821']
    for (const [index, field] of fields.entries()) {
      await expect(review.getByRole('term').nth(index)).toHaveText(field)
      await expect(review.getByRole('definition').nth(index)).toHaveText(values[index]!)
    }
    const pay = app.getByRole('button', { name: 'Pay bill' })
    await pay.tap()
    const confirm = page.getByRole('dialog', { name: /^Pay .+ to Northstar Energy\?$/ })
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await confirm.getByRole('button', { name: 'Cancel' }).tap()
    await expect(confirm).toBeHidden()
    await expect(pay).toBeInViewport()

    await pay.tap()
    await confirm.getByRole('button', { name: /^Pay / }).tap()
    const receipt = app.getByRole('region', { name: 'Receipt details' })
    for (const [index, field] of fields.entries()) {
      await expect(receipt.getByRole('term').nth(index)).toHaveText(field)
      await expect(receipt.getByRole('definition').nth(index)).toHaveText(values[index]!)
    }
    await app.getByRole('button', { name: 'Back to Pay' }).tap()
    await expect(app.getByRole('article', { name: 'Next bill' })).toContainText('City Water')

    // Daylist at 390px uses AmbientShell's narrow layout: PageHead + BottomTabs with all four icons visible and labels untruncated.
    await page.goto('/?view=prototypes&device=phone#examples-daylist')
    const daylist = page.getByRole('group', { name: 'Daylist live preview' })
    await expect(daylist.locator('[data-head="page"]')).toBeVisible()
    const bottomTabs = daylist.locator('[data-slot="bottom-tabs"]')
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
    expect(tabs).toEqual([
      { text: 'Today', truncated: false, iconVisible: true },
      { text: 'Stack', truncated: false, iconVisible: true },
      { text: 'Upcoming', truncated: false, iconVisible: true },
      { text: 'Projects', truncated: false, iconVisible: true },
    ])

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

    // Errands («A list read at a glance», «The frame holds still»): every row is one height, and nothing that is
    // not a row moves while the content changes by a filter, a grouping, a search and a tick.
    await page.goto('/?view=prototypes&device=phone#examples-errands')
    const errands = page.getByRole('group', { name: 'Errands live preview' })
    await expect(errands.getByRole('button', { name: 'Search', exact: true })).toBeVisible()
    const drawn = () =>
      errands.evaluate((node) => {
        // Measured from the preview's own corner: the page around it may scroll when a control is tapped.
        const origin = node.getBoundingClientRect()
        const box = (selector: string) => {
          const rect = node.querySelector(selector)!.getBoundingClientRect()
          return [rect.x - origin.x, rect.y - origin.y, rect.width, rect.height].map(Math.round)
        }
        const rows = [...node.querySelectorAll('[data-slot="item-list"] > li:not([data-slot="hover-highlight"])')]
        return {
          frame: {
            head: box('[data-head="page"]'),
            search: box('button[aria-label="Search"]'),
            grouping: box('button[aria-label="Group by project"]'),
            tabs: box('[data-slot="bottom-tabs"]'),
            firstHeading: box('[data-slot="item-group-heading"]'),
          },
          rowHeights: [...new Set(rows.map((row) => Math.round(row.getBoundingClientRect().height)))],
          ledgerStarts: [...new Set([...node.querySelectorAll('[data-slot="item-row-ledger-text"]')].map((cell) => Math.round(cell.getBoundingClientRect().x)))],
        }
      })
    const first = await drawn()
    // Each project is one raised group of rows: its list is divided by itself, and the card is a surface of its own.
    const groups = errands.locator('[data-slot="item-group-rows"]')
    await expect(groups.first()).toHaveAttribute('data-variant', 'raised')
    await expect(groups.first().locator('[data-slot="item-list"]')).toHaveAttribute('data-divided')
    expect(await errands.evaluate((node) => ((window as unknown as { __sigridSurfaces?: { conflicts: () => { card: Element }[] } }).__sigridSurfaces?.conflicts() ?? []).filter((found) => node.contains(found.card)).length)).toBe(0)
    expect(first.rowHeights).toHaveLength(1)
    expect(first.ledgerStarts).toHaveLength(1)
    const held = async () => {
      const now = await drawn()
      expect(now.frame).toEqual(first.frame)
      expect(now.rowHeights).toEqual(first.rowHeights)
      expect(now.ledgerStarts).toEqual(first.ledgerStarts)
    }
    await errands.getByRole('button', { name: 'Bills', exact: true }).tap()
    await held()
    await errands.getByRole('button', { name: 'Group by project' }).tap()
    await held()
    await errands.getByRole('button', { name: 'Search', exact: true }).tap()
    const field = errands.getByRole('searchbox', { name: 'Search the tasks' })
    await expect(field).toBeFocused()
    await field.fill('pay')
    await expect(errands.getByRole('button', { name: /^Pay the water bill/ })).toBeVisible()
    await held()
    await errands.getByRole('checkbox', { name: 'Complete: Pay the electricity bill' }).press('Space')
    // The row is gone; the notice that offers Undo names the task too, so the name is anchored at its start.
    await expect(errands.getByRole('button', { name: /^Pay the electricity bill/ })).toBeHidden()
    await held()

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
