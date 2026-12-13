// Product-like flows across the two-tier showcase: persistent top Theme selector on Tier 1,
// flagship multi-place theme apps on Tier 2, Undo feedback, Wizard continuity, and R14 frame stability.
import { expect, test, type Page } from 'playwright/test'

async function checkTourFrame(page: Page) {
  await page.goto('/?view=tutorial')
  const jump = page.getByRole('combobox', { name: 'Jump to step in Guided tour' })
  const progress = page.getByRole('progressbar', { name: 'Guided tour progress' })
  const nav = page.getByRole('navigation', { name: 'Guided tour navigation' })
  const back = nav.getByRole('button').first()
  const next = nav.getByRole('button').last()
  const frame = () => Promise.all([jump, progress, back, next].map((control) => control.boundingBox()))
  await expect(nav).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect(nav).toBeInViewport({ ratio: 1 })
  const initial = await frame()
  const titleY = (await page.locator('#tutorial-color-title').boundingBox())!.y

  const apply = page.getByRole('button', { name: 'Apply to showcase' })
  const applyBox = await apply.boundingBox()
  await apply.click()
  expect(await page.getByRole('button', { name: 'Applied' }).boundingBox()).toEqual(applyBox)
  await page.getByRole('button', { name: 'View theme setup code' }).click()
  await page.getByRole('button', { name: 'Copy code' }).scrollIntoViewIfNeeded()
  expect(await frame()).toEqual(initial)

  for (const id of ['harmony', 'surfaces', 'fields', 'typography', 'motion', 'interaction', 'layout']) {
    await next.click()
    const heading = page.locator(`#tutorial-${id}-title`)
    await expect(heading).toBeFocused()
    await expect(heading).toBeInViewport({ ratio: 1 })
    expect((await heading.boundingBox())!.y).toBe(titleY)
    expect(await frame()).toEqual(initial)
  }
  await back.press('Enter')
  await expect(page.locator('#tutorial-interaction-title')).toBeFocused()
  expect(await frame()).toEqual(initial)
}

test('action feedback supports Undo and an honest save retry', async ({ page }) => {
  await test.step('undo restores the completed task to the same list in Daodan Studio (Dreamdiver)', async () => {
    await page.goto('/?view=theme-dreamdiver')
    const app = page.getByRole('group', { name: 'Daodan Studio live preview' })
    const task = 'Send the kitchen measurements'
    const list = app.getByRole('list', { name: 'Other due tasks' })
    const row = list.getByRole('button', { name: new RegExp(task) })
    await expect(list.getByRole('listitem').nth(1)).toHaveCSS('border-top-left-radius', '0px')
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

  await test.step('Ritmo keeps tasks across schemes and undoes completion in Corallo', async () => {
    await page.goto('/theme-bench.html?theme=corallo')
    const app = page.getByRole('group', { name: 'Ritmo in Corallo' })
    const task = 'Prenotare la sala'
    await app.getByRole('button', { name: 'Aggiungi attività' }).click()
    const editor = app.getByRole('dialog', { name: 'Nuova attività' })
    const title = editor.getByRole('textbox', { name: 'Attività' })
    await title.fill(task)
    await title.press('Enter')
    const box = app.getByRole('checkbox', { name: task })
    await expect(box).toBeVisible()
    await app.getByRole('button', { name: 'Tema scuro' }).click()
    await expect(app.locator('[data-theme="corallo"]')).toHaveAttribute('data-scheme', 'dark')
    await box.press('Space')
    await expect(box).toBeHidden()
    const notice = app.getByRole('status', { name: 'Notifiche' })
    await expect(notice).toContainText('Attività completata')
    await notice.getByRole('button', { name: 'Annulla' }).click()
    await expect(box).not.toBeChecked()
    await expect(box).toBeVisible()
  })

  await test.step('a notice in the Phazly phone preview stays inside the frame and supports Undo', async () => {
    await page.goto('/?view=theme-kinetic')
    const phazly = page.getByRole('group', { name: 'Phazly live preview' })
    await expect(phazly).toContainText('2 di 4 registrati')
    await phazly.getByRole('button', { name: 'Registra pasto' }).click()
    await expect(phazly).toContainText('3 di 4 registrati')
    const notice = phazly.getByRole('status', { name: 'Notifiche' })
    const card = notice.locator('[data-part="root"]').first()
    await expect(card).toContainText('Registrato «Pranzo»')
    const frame = (await phazly.locator('[data-sample="theme-stage"]').boundingBox())!
    const toast = (await card.boundingBox())!
    expect(toast.x).toBeGreaterThanOrEqual(frame.x)
    expect(toast.x + toast.width).toBeLessThanOrEqual(frame.x + frame.width)
    await notice.getByRole('button', { name: 'Annulla' }).click()
    await expect(phazly).toContainText('2 di 4 registrati')
  })

  await test.step('the same meal follows the active theme, the switch and reduced motion', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const calories = page.locator('[data-slot="progress-ring-value"] [data-slot="count"]')
    const log = page.getByRole('button', { name: 'Registra pasto', exact: true })
    const undo = page.getByRole('button', { name: 'Annulla', exact: true })
    const watch = async (theme: string) => {
      await page.goto(`/theme-bench.html?theme=${theme}&app=kinetic&device=phone`)
      await expect(calories).toHaveText('1.453')
      await expect(calories).not.toHaveAttribute('data-rolling')
      // Record each short transition at the mutation, even when the test runner is busy.
      await calories.evaluate((node) => {
        new MutationObserver(() => {
          const direction = node.getAttribute('data-rolling')
          if (direction) {
            const previous = node.querySelector('[data-slot="count-previous"][aria-hidden="true"]')?.getAttribute('data-value')
            node.setAttribute('data-last-roll', [direction, getComputedStyle(node).getPropertyValue('--count-duration'), previous].join(' '))
          }
        }).observe(node, { attributeFilter: ['data-rolling'] })
      })
    }
    await watch('kinetic')
    await log.click()
    await expect(calories).toHaveText('786')
    await expect(calories).toHaveAttribute('data-last-roll', 'down 190ms 1.453')
    await undo.click()
    await expect(calories).toHaveAttribute('data-last-roll', 'up 190ms 786')
    await page.getByRole('button', { name: 'Disable animations' }).click()
    await expect(page).toHaveURL(/animated=0/)
    await log.click()
    await expect(calories).toHaveText('786')
    await expect(calories).toHaveAttribute('data-last-roll', 'up 190ms 786')
    await watch('margin')
    await log.click()
    await expect(calories).toHaveText('786')
    await expect(calories).not.toHaveAttribute('data-last-roll')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await watch('kinetic')
    await log.click()
    await expect(calories).toHaveText('786')
    await expect(calories).not.toHaveAttribute('data-last-roll')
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

test('outer showcase shell stays neutral while isolated stages switch palettes, layouts, and themes and Venti Wizard preserves answers on Back', async ({ page }) => {
  await test.step('the guided tour keeps both actions in place on desktop', () => checkTourFrame(page))
  await test.step('Daodan preferences fit below the bench toolbar and leave the sidebar tools usable', async () => {
    await page.goto('/theme-bench.html?theme=meridian&app=dreamdiver&place=preferences')
    const preview = page.getByRole('group', { name: 'Daodan Studio in Meridian' })
    await expect(page.getByRole('toolbar', { name: 'Theme bench' })).toHaveCSS('height', '48px')
    await expect(preview).toBeInViewport({ ratio: 1 })
    const host = preview.getByRole('heading', { name: 'Imago host behaviour' })
    const profile = preview.getByRole('heading', { name: 'Theme profile' })
    expect((await profile.boundingBox())!.y).toBe((await host.boundingBox())!.y)

    const scheme = preview.getByRole('button', { name: 'Switch to dark scheme' })
    await preview.getByRole('button', { name: 'Command palette' }).press('ArrowRight')
    await expect(scheme).toBeFocused()
    await scheme.click()
    await expect(page).toHaveURL(/scheme=dark/)
  })
  await page.goto('/?view=primitives#button')
  await expect(page.getByRole('heading', { name: 'Button', level: 1 })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'base')
  const tools = page.getByRole('toolbar', { name: 'Showcase tools' })
  await expect(tools.getByRole('combobox', { name: 'Theme' })).toHaveCount(0)
  await expect(tools.getByRole('button', { name: 'Look' })).toHaveCount(0)

  // FrameShell demo switches structural layout preset and preview stage theme orthogonally without mutating outer html.
  await page.goto('/?view=layouts#theme-shell')
  const frameSample = page.locator('[data-sample="theme-shell"]')
  await expect(frameSample).toHaveAttribute('data-frame-preview', 'workspace')
  await page.getByRole('radio', { name: /HUD/ }).click()
  await expect(frameSample).toHaveAttribute('data-frame-preview', 'hud')
  await page.getByRole('combobox', { name: 'Preview stage theme' }).click()
  await page.getByRole('option', { name: 'Neo-Tokyo', exact: true }).click()
  await expect(frameSample).toHaveAttribute('data-theme-preview', 'neotokyo')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'base')

  // Palettes & OKLCH Generator picks a global palette in isolation and jumps directly into a ThemePage stage.
  await page.goto('/?view=foundations#themes-colors')
  const nitro = page.getByRole('radio', { name: 'Nitro Orange' })
  await nitro.click()
  await expect(nitro).toHaveAttribute('aria-checked', 'true')
  await expect(nitro.locator('[data-slot="palette-seed"]')).toHaveCSS('background-color', 'rgb(255, 106, 0)')
  const latte = page.getByRole('radio', { name: 'Cosmic Latte' })
  await latte.click()
  await expect(latte.locator('[data-slot="palette-seed"]')).toHaveCSS('background-color', 'rgb(255, 248, 231)')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'base')
  await page.getByRole('combobox', { name: 'Target theme for palette preview' }).click()
  await page.getByRole('option', { name: 'Ashfall' }).click()
  await page.getByRole('button', { name: 'Try on Ashfall' }).click()

  await expect(page).toHaveURL(/view=theme-ashfall/)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'base')
  await expect(page.getByText('Palette: Cosmic Latte')).toBeVisible()
  await page.getByRole('button', { name: 'Reset Ashfall' }).click()
  await expect(page.getByText('Ashfall native surfaces')).toBeVisible()

  const app = page.getByRole('group', { name: 'Venti Workspace live preview' })
  await app.getByRole('button', { name: 'Opzioni' }).click()
  const name = app.getByRole('textbox', { name: 'Nome reparto' })
  await name.fill('Harbor Studio')
  await app.getByRole('button', { name: 'Avanti' }).click()
  await app.getByRole('button', { name: 'Indietro', exact: true }).click()
  await expect(name).toHaveValue('Harbor Studio')
  await app.getByRole('button', { name: 'Avanti' }).click()
  await app.getByRole('button', { name: 'Attiva reparto' }).click()
  await expect(app.getByRole('status', { name: 'Notifiche' })).toContainText('Harbor Studio')

  // Regional tinting in real Chromium CSS cascade: darker StatusBar (`StatusCell tone="success"`), darker TitleBar on
  // Dreamdiver's `frame="sheet"`, and darker Cards in Light mode paint opaque dark surfaces (winning over @layer
  // utilities) and hold WCAG >= 4.5:1.
  await page.goto('/?view=theme-dreamdiver')
  const anatomy = page.getByRole('group', { name: 'Dreamdiver desktop frame preview' })
  // The frame is the app's, not the theme's: every theme page starts from Workspace, so choose the sheet frame here.
  await page.getByRole('combobox', { name: 'Preview frame layout' }).click()
  await page.getByRole('option', { name: /Suite/ }).click()
  await page.getByRole('button', { name: /Harmony, tints & sound/ }).click()
  const regionGroup = page.getByRole('group', { name: 'Theme region to tint' })
  const presetGroup = page.getByRole('group', { name: 'Region tonal preset' })
  await regionGroup.getByRole('button', { name: 'Status Bar', exact: true }).click()
  await presetGroup.getByRole('button', { name: 'Darker', exact: true }).click()
  await regionGroup.getByRole('button', { name: 'Title Bar', exact: true }).click()
  await presetGroup.getByRole('button', { name: 'Darker', exact: true }).click()
  await regionGroup.getByRole('button', { name: 'Cards', exact: true }).click()
  await presetGroup.getByRole('button', { name: 'Darker', exact: true }).click()

  const tintMetrics = await anatomy.evaluate((stage) => {
    const parseRgb = (cssColor: string): [number, number, number, number] => {
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = cssColor
      ctx.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
      return [r!, g!, b!, a! / 255]
    }
    const lum = ([r, g, b]: [number, number, number, number]) => {
      const ch = (v: number) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
    }
    const ratio = (a: string, b: string) => {
      const l1 = lum(parseRgb(a))
      const l2 = lum(parseRgb(b))
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
    }
    const bar = stage.querySelector<HTMLElement>('[data-slot="status-bar"]')!
    const footer = bar.closest<HTMLElement>('[data-slot="app-shell-footer"]') ?? bar
    const statusBg = getComputedStyle(footer).backgroundColor
    const statusRgba = parseRgb(statusBg)
    const successCell = bar.querySelector<HTMLElement>('[data-slot="status-cell"][data-tone="success"]')!
    const plainCell = bar.querySelectorAll<HTMLElement>('[data-slot="status-cell"]')[1]!

    const titleBar = stage.querySelector<HTMLElement>('[data-slot="title-bar"]')!
    const titleBg = getComputedStyle(titleBar).backgroundColor
    const titleRgba = parseRgb(titleBg)

    const card = stage.querySelector<HTMLElement>('[data-slot="card"]')!
    const cardBg = getComputedStyle(card).backgroundColor
    const cardRgba = parseRgb(cardBg)
    const cardTitle = card.querySelector<HTMLElement>('[data-slot="card-title"]')!

    return {
      statusAlpha: statusRgba[3],
      statusLum: lum(statusRgba),
      successRatio: ratio(getComputedStyle(successCell).color, statusBg),
      plainRatio: ratio(getComputedStyle(plainCell).color, statusBg),
      titleAlpha: titleRgba[3],
      titleLum: lum(titleRgba),
      cardAlpha: cardRgba[3],
      cardLum: lum(cardRgba),
      cardTitleRatio: ratio(getComputedStyle(cardTitle).color, cardBg),
    }
  })
  expect(tintMetrics.statusAlpha).toBeGreaterThan(0.95)
  expect(tintMetrics.statusLum).toBeLessThan(0.08)
  expect(tintMetrics.successRatio).toBeGreaterThanOrEqual(4.5)
  expect(tintMetrics.plainRatio).toBeGreaterThanOrEqual(4.5)
  expect(tintMetrics.titleAlpha).toBeGreaterThan(0.95)
  expect(tintMetrics.titleLum).toBeLessThan(0.08)
  expect(tintMetrics.cardAlpha).toBeGreaterThan(0.95)
  expect(tintMetrics.cardLum).toBeLessThan(0.08)
  expect(tintMetrics.cardTitleRatio).toBeGreaterThanOrEqual(4.5)

  await test.step('Atlante keeps the report dark and its scan intact across pane changes', async () => {
    await page.goto('/?view=theme-meridian')
    await expect(page.getByRole('group', { name: 'Atlante live preview' })).toBeVisible()
    const launch = page.getByRole('link', { name: 'Open Atlante' })
    await expect(launch).toHaveAttribute('href', './atlante.html')
    await page.goto('/atlante.html')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'meridian')
    await expect(page.locator('[data-slot="multi-pane"]')).toHaveAttribute('data-visible-columns', '3')
    const collapse = page.getByRole('button', { name: 'Comprimi la barra laterale' })
    const expand = page.getByRole('button', { name: 'Espandi la barra laterale' })
    await collapse.click()
    await expect(expand).toHaveAttribute('aria-expanded', 'false')
    const hideReport = page.getByRole('button', { name: 'Nascondi risultati' })
    await hideReport.click()
    await expect(page.getByRole('region', { name: 'Rapporto' })).toBeHidden()
    await page.reload()
    await page.getByRole('button', { name: 'Mostra risultati' }).click()
    await expand.click()
    await expect(collapse).toHaveAttribute('aria-expanded', 'true')
    const report = page.getByRole('region', { name: 'Rapporto' })
    await expect(report.locator('[data-theme="meridian"]')).toHaveAttribute('data-scheme', 'dark')
    await page.getByRole('textbox', { name: 'Nome scansione' }).fill('Caffè nel centro')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Configura' }).click()
    await expect(page.getByRole('textbox', { name: 'Nome scansione' })).toHaveValue('Caffè nel centro')
    await page.getByRole('button', { name: 'Avvia scansione' }).click()
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(report.getByRole('heading', { name: 'Caffè nel centro' })).toBeVisible()
    await expect(report.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '36', { timeout: 12_000 })
    await expect(report.getByRole('button', { name: 'Esporta CSV' })).toBeEnabled()
  })
})

test.describe('phone flagship & R14 stability', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('theme-lab redirect, narrow BottomTabs labels, PillBar, and R14 still-frame checks pass', async ({ page }) => {
    test.setTimeout(90_000)
    await test.step('the guided tour keeps both actions in reach on a phone', () => checkTourFrame(page))

    await test.step('the bench wraps above the phone preview and keeps profile labels readable', async () => {
      await page.goto('/theme-bench.html?theme=meridian&app=dreamdiver&place=preferences&device=phone')
      const preview = page.getByRole('group', { name: 'Daodan Studio in Meridian' })
      await expect(preview).toBeInViewport({ ratio: 1 })
      const frame = preview.getByRole('term').filter({ hasText: 'Frame' })
      expect(await frame.evaluate((term) => {
        const label = document.createRange()
        label.selectNodeContents(term)
        return label.getClientRects().length
      })).toBe(1)
    })

    await page.goto('/theme-lab.html?mode=neotokyo')
    await expect(page).toHaveURL(/view=theme-neotokyo/)
    await expect(page.getByRole('heading', { name: 'Neo-Tokyo', level: 1 })).toBeVisible()

    // Daodan Studio phone frame uses ThemeShell's narrow layout: PageHead + BottomTabs with icons visible and labels untruncated.
    await page.goto('/?view=theme-dreamdiver')
    const phoneFrame = page.getByRole('group', { name: 'Dreamdiver phone frame preview' })
    await expect(phoneFrame.locator('[data-head="page"]')).toBeVisible()
    const bottomTabs = phoneFrame.locator('[data-slot="bottom-tabs"]')
    await expect(bottomTabs).toBeVisible()
    const tabs = await bottomTabs.evaluate((node) =>
      [...node.querySelectorAll<HTMLElement>('[data-slot="toolbar-tab"]')].map((button) => {
        const label = button.querySelector<HTMLElement>('[data-slot="toolbar-tab-word"]') ?? button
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
    // The row that was completed goes; the focus goes on to the next one, not to the page.
    await expect(stage.getByRole('checkbox', { name: 'Complete: Renew the gym for the year' })).toBeFocused()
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

test('sound sets page auditions procedural Web Audio packs with zero recorded WAV sources or fetches', async ({ page }) => {
  const pageErrors: string[] = []
  const audioRequests: string[] = []
  page.on('pageerror', (err) => pageErrors.push(err.message))
  page.on('request', (req) => {
    if (/\.wav\b|\/__sigrid\/sounds/i.test(req.url())) audioRequests.push(req.url())
  })

  await page.goto('/?view=sound')
  await expect(page.getByRole('heading', { name: 'Sound sets' })).toBeVisible()
  await expect(page.getByText('Web Audio', { exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Sound source' })).toHaveCount(0)
  await expect(page.getByText(/Recorded|48 kHz WAV|Starter recordings|\(Dreamdiver\)|\(Margin\)|\(Ashfall\)/i)).toHaveCount(0)

  await page.getByRole('combobox', { name: 'Sound set' }).click()
  await expect(page.getByRole('option', { name: 'Precision', exact: true })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Telemetry', exact: true })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Mechanical', exact: true })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Chrono', exact: true })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Felt', exact: true })).toBeVisible()
  await page.getByRole('option', { name: 'Warm', exact: true }).click()
  await page.locator('button[data-sound-cue="commit"]').click()

  // A sequence already started must stop on mute, even if volume is restored immediately.
  const volume = page.locator('[data-showcase-example="sound-sets"] [role=slider]').first()
  await page.clock.install()
  await page.getByRole('button', { name: 'Play all seven' }).click()
  const playing = page.getByText('Playing', { exact: true })
  await expect(playing).toBeVisible()
  await volume.press('Home')
  await expect(volume).toHaveAttribute('aria-valuenow', '0')
  await expect(playing).toHaveCount(0)
  await volume.press('ArrowRight')
  await page.clock.fastForward(1100)
  await expect(playing).toHaveCount(0)
  expect(audioRequests).toEqual([])
  expect(pageErrors).toEqual([])
})
