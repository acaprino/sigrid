// End-to-end coverage and `auditPage` checks for all dedicated layout test apps in `theme-bench.html`,
// plus the expanded `Layout patterns` and `Compose a frame` galleries in `/?view=layouts`.
import { expect, test, type Page } from 'playwright/test'
import { auditPage } from '../../bin/page-audit.mjs'
import { waitFrames } from './helpers/component-contract'

const LAYOUT_APPS = [
  { id: 'spaces', theme: 'ashfall', brand: 'Product' },
  { id: 'notebook', theme: 'dreamdiver', brand: 'Folio' },
  { id: 'canvas', theme: 'meridian', brand: 'Atelier' },
  { id: 'studio', theme: 'brera', brand: 'Cut Studio' },
  { id: 'sections', theme: 'velina', brand: 'Parcel Desk' },
  { id: 'scoreboard', theme: 'kinetic', brand: 'Matchday' },
  { id: 'reading', theme: 'andante', brand: 'Almanac' },
  { id: 'focus', theme: 'neotokyo', brand: 'Triage Focus' },
  { id: 'directory', theme: 'margin', brand: 'Archive Directory' },
] as const

const actionableFindings = async (page: Page, touch: boolean) => {
  // A heading of three lines takes its wider leading a frame after it has been measured (`watchHeading`).
  await waitFrames(page, 3)
  const { findings } = await page.evaluate(auditPage, {
    touch,
    ignore: [{ selector: '[data-gallery-option]', reason: 'A drawing of another theme, in the showcase around the example app' }],
  })
  return findings.filter((finding) => !finding.known)
}

test('every dedicated layout test app passes desktop audit, zero overflow, and interactive layout wiring', async ({ page }) => {
  for (const app of LAYOUT_APPS) {
    await test.step(`desktop ${app.id} (${app.theme})`, async () => {
      await page.goto(`/theme-bench.html?theme=${app.theme}&app=${app.id}&scheme=light`)
      const stage = page.locator('[data-stage-id="bench"]')
      await expect(stage).toBeVisible()
      expect(await actionableFindings(page, false), `${app.id} light`).toEqual([])

      const overflow = await stage.evaluate((el) => el.scrollWidth - el.clientWidth)
      expect(overflow, `${app.id} horizontal overflow`).toBeLessThanOrEqual(1)

      if (app.id === 'canvas') {
        const railMetrics = await stage.locator('[data-slot="tool-rail"]').evaluate((el) => ({
          verticalOverflow: el.scrollHeight - el.clientHeight,
          horizontalOverflow: el.scrollWidth - el.clientWidth,
        }))
        expect(railMetrics, 'ToolRail in canvas must have zero phantom scroll overflow').toEqual({
          verticalOverflow: 0,
          horizontalOverflow: 0,
        })
      }

      // Switch scheme inside the app toolbar and re-audit dark mode.
      await stage.getByRole('button', { name: 'Switch to dark scheme' }).click()
      expect(await actionableFindings(page, false), `${app.id} dark`).toEqual([])
    })
  }

  await test.step('unified sheet (Folio) adds and switches DocumentTabs', async () => {
    await page.goto('/theme-bench.html?theme=dreamdiver&app=notebook')
    const stage = page.locator('[data-stage-id="bench"]')
    await expect(stage.locator('[data-slot="title-bar"][data-unified]')).toBeVisible()
    await stage.getByRole('button', { name: 'New note' }).click()
    await expect(stage.getByRole('heading', { name: 'Untitled 4' })).toBeVisible()
  })

  await test.step('7-place directory docks inspector beside sidebar and clears SelectionToolbar on Escape', async () => {
    await page.goto('/theme-bench.html?theme=ashfall&app=directory')
    const stage = page.locator('[data-stage-id="bench"]')
    const sidebarBox = (await stage.locator('[data-slot="sidebar"]').boundingBox())!
    const inspectorBox = (await stage.locator('[data-slot="inspector"]').boundingBox())!
    const contentBox = (await stage.locator('[data-slot="app-shell-content"]').boundingBox())!
    expect(inspectorBox.x).toBeGreaterThanOrEqual(sidebarBox.x + sidebarBox.width - 2)
    expect(contentBox.x).toBeGreaterThanOrEqual(inspectorBox.x + inspectorBox.width - 2)

    const selectionBar = stage.locator('[data-slot="selection-toolbar"]')
    await expect(selectionBar).toContainText('1 selected')
    // The icon-only tool shows its name in a hint on focus: the first Escape dismisses the hint, the next clears the selection.
    const assign = selectionBar.getByRole('button', { name: 'Assign reviewer' })
    await assign.focus()
    await expect(page.locator('[data-slot="tooltip-content"]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-slot="tooltip-content"]')).toBeHidden()
    await expect(selectionBar).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(selectionBar).toBeHidden()
    await expect(stage.getByRole('checkbox', { name: 'Select REC-101' })).toBeFocused()
  })

  await test.step('focus frame keeps Page fit triage action stationary across items (R14)', async () => {
    await page.goto('/theme-bench.html?theme=base&app=focus')
    const stage = page.locator('[data-stage-id="bench"]')
    const approve = stage.getByRole('button', { name: 'Approve & next' })
    const before = await approve.boundingBox()
    await approve.click()
    await expect(stage.getByText('2 of 3')).toBeVisible()
    expect(await approve.boundingBox()).toEqual(before)
  })
})

test.describe('dedicated layout test apps on a phone (390 px)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('every layout test app converges cleanly on touch phone, using Drawer for >5 places and BottomTabs for <=5', async ({ page }) => {
    for (const app of LAYOUT_APPS) {
      await test.step(`phone ${app.id}`, async () => {
        await page.goto(`/theme-bench.html?theme=${app.theme}&app=${app.id}&device=phone`)
        const stage = page.locator('[data-stage-id="bench"]')
        await expect(stage).toBeVisible()
        if (app.id === 'directory') {
          await expect(stage.locator('[data-slot="bottom-tabs"]')).toHaveCount(0)
          await expect(stage.locator('[data-sidebar-trigger]')).toBeVisible()
        } else {
          await expect(stage.locator('[data-slot="bottom-tabs"]')).toBeVisible()
        }
        const overflow = await stage.evaluate((el) => el.scrollWidth - el.clientWidth)
        expect(overflow, `${app.id} phone overflow`).toBeLessThanOrEqual(1)
        expect(await actionableFindings(page, true), `${app.id} phone audit`).toEqual([])
      })
    }
  })
})

test('Layouts chapter includes all 20 patterns, deep-links to test apps, and composes frameless/keys/menubar frames', async ({ page }) => {
  await page.goto('/?view=layouts#patterns')
  await page.getByRole('radio', { name: /^Spaces/ }).click()
  await expect(page.locator('[data-sample="app-shell"] [data-slot="rail-sidebar"]')).toBeVisible()
  await page.getByRole('link', { name: /Orbit Spaces/ }).click()
  await expect(page.getByRole('group', { name: 'Orbit Spaces live preview' })).toBeVisible()

  await page.goto('/?view=layouts#compose')
  const frame = page.locator('[data-sample="composed-frame"]')
  await test.step('the copied frame includes the adaptive search and the grouped rail menu', async () => {
    await page.getByRole('radio', { name: /^Rail \+ sidebar/ }).click()
    const projects = frame.getByRole('navigation', { name: 'Projects' })
    await expect(projects.getByRole('button', { name: 'Projects', exact: true })).toHaveAttribute('aria-expanded', 'true')
    const toggle = page.getByRole('button', { name: 'The code of this frame' })
    await toggle.click()
    const code = page.locator('[data-sample="composed-code"]')
    await expect(code).toContainText('search="adaptive"')
    await expect(code).toContainText('<SidebarGroup label="Projects" collapsible rail="menu">')
    await toggle.click()
  })
  await page.getByRole('radio', { name: /^Labelled keys/ }).click()
  await expect(frame.getByRole('toolbar', { name: 'Places' })).toBeVisible()
  await page.getByRole('switch', { name: 'Menu bar in title bar' }).locator('..').click()
  await expect(frame.getByRole('menubar', { name: 'Workspace' })).toBeVisible()
  await page.getByRole('radio', { name: /^Lines, no top bar/ }).click()
  await expect(frame.locator('[data-slot="title-bar"]')).toHaveCount(0)
  await page.getByRole('radio', { name: /^Lines, inset tabs/ }).click()
  await expect(frame.locator('[data-slot="rail"]')).toBeVisible()
  await frame.locator('[data-slot="title-bar"]').getByRole('tab', { name: 'Contract' }).click()
  await expect(frame.getByRole('heading', { name: 'Electricity contract' })).toBeVisible()
  await page.getByRole('button', { name: 'The code of this frame' }).click()
  await expect(page.locator('[data-sample="composed-code"]')).toContainText('top="inset"')
})
