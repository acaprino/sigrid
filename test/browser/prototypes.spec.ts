// Product-like flows across the two-tier showcase: persistent top Theme selector on Tier 1,
// flagship multi-place theme apps on Tier 2, Undo feedback, Wizard continuity, and R14 frame stability.
import { expect, test, type Locator, type Page } from 'playwright/test'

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

/** A notice a person can read and press: whole inside its stage, with nothing over it. */
async function expectNoticeInReach(stage: Locator, card: Locator) {
  // Bring the stage into the window, never the notice: that would scroll the app to it.
  await stage.scrollIntoViewIfNeeded()
  await expect.poll(async () => {
    const frame = (await stage.boundingBox())!
    const box = (await card.boundingBox())!
    const inside = box.x >= frame.x && box.x + box.width <= frame.x + frame.width && box.y >= frame.y && box.y + box.height <= frame.y + frame.height
    return inside && await card.evaluate((node) => {
      const { left, top, width, height } = node.getBoundingClientRect()
      return node.contains(document.elementFromPoint(left + width / 2, top + height / 2))
    })
  }).toBe(true)
}

test('Faro keeps room settings separate and opens the schedule above the page in Lume', async ({ page }) => {
  await page.goto('/theme-bench.html?theme=lume&device=phone&scheme=dark&animated=0')
  const app = page.getByRole('group', { name: 'Faro in Lume' })
  const room = app.locator('[data-slot="place"][data-current]')
  const edit = app.getByRole('button', { name: 'Spegnimento', exact: true })
  await expect(edit).toBeVisible()
  const slider = app.getByRole('slider', { name: 'Luminosità' })

  await test.step('the dimmer and the ring follow the lights and remember the last level', async () => {
    const ring = app.getByRole('progressbar', { name: 'Luminosità della stanza' })
    const more = app.getByRole('button', { name: 'Aumenta luminosità' })
    const less = app.getByRole('button', { name: 'Riduci luminosità' })
    const level = async (value: string) => {
      await expect(ring).toHaveAttribute('aria-valuenow', value)
      await expect(slider).toHaveAttribute('aria-valuenow', value)
    }
    await more.click()
    await level('75')
    await less.click()
    await level('65')
    await slider.press('End')
    await level('100')
    await expect(ring).toHaveAttribute('data-state', 'active')
    await expect(more).toBeDisabled()
    await slider.press('Home')
    await level('1')
    await expect(less).toBeDisabled()
    await more.click()
    await room.getByText('Piantana', { exact: true }).click()
    await expect(room).toContainText('1 accesa su 3')
    await room.getByRole('switch', { name: 'Libreria' }).press('Space')
    await level('0')
    await expect(room).toContainText('Tutte spente')
    await expect(more).toBeDisabled()
    await expect(slider).toBeDisabled()
    await room.getByText('Luce TV', { exact: true }).click()
    await level('11')
  })

  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuenow', '12')
  const before = await edit.boundingBox()
  await app.getByRole('button', { name: 'Studio' }).click()
  await expect(slider).toHaveAttribute('aria-valuenow', '85')
  await expect.poll(async () => (await edit.boundingBox())?.y).toBe(before?.y)
  await app.getByRole('button', { name: 'Soggiorno' }).click()
  await expect(slider).toHaveAttribute('aria-valuenow', '12')

  await edit.press('Enter')
  const sheet = app.getByRole('dialog', { name: 'Spegnimento automatico' })
  await expect(sheet).toHaveAttribute('data-side', 'bottom')
  const time = sheet.getByRole('listbox', { name: 'Ora' })
  await expect(time.getByRole('option', { selected: true })).toHaveText('23:30')
  await time.press('ArrowUp')
  await expect(time.getByRole('option', { selected: true })).toHaveText('23:15')
  await sheet.getByRole('combobox', { name: 'Ripeti' }).click()
  const menu = app.getByRole('listbox').filter({ has: page.getByRole('option', { name: 'Fine settimana' }) })
  await expect(menu).toBeVisible()
  const lightness = await app.evaluate((element) => ['card', 'sheet-content', 'select-content'].map((slot) => {
    const layer = element.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!
    const rgb = getComputedStyle(layer).backgroundColor.match(/[\d.]+/g)!.map(Number)
    return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  }))
  expect(lightness[0]).toBeLessThan(lightness[1]!)
  expect(lightness[1]).toBeLessThan(lightness[2]!)
  await menu.getByRole('option', { name: 'Fine settimana' }).click()
  await sheet.getByRole('button', { name: 'Salva' }).click()
  await expect(edit).toBeFocused()
  await expect(room).toContainText('Fine settimana')
  await expect(room).toContainText('23:15')
  await app.getByRole('button', { name: 'Annulla' }).click()
  await expect(room).toContainText('Ogni giorno')
  await expect(room).toContainText('23:30')

  await page.getByRole('button', { name: 'Desktop', exact: true }).click()
  await app.getByRole('button', { name: 'Tema chiaro' }).click()
  await expect(slider).toHaveAttribute('aria-valuenow', '12')
  await edit.click()
  await expect(sheet).toHaveAttribute('data-slot', 'dialog-content')
  await expect(sheet.getByRole('combobox', { name: 'Ora' })).toContainText('23:30')
  await page.keyboard.press('Escape')
  await expect(edit).toBeFocused()
})

test('action feedback supports Undo and an honest save retry', async ({ page }) => {
  // Each step opens the page of another app.
  test.slow()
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
        heading: xOf('[data-slot="app-shell-content"] [data-slot="heading"]'),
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

    // On the bench the app is the page: its notice fits the stage, and each place has the page's one h1.
    await page.goto('/theme-bench.html?theme=dreamdiver&app=dreamdiver')
    const bench = page.getByRole('group', { name: 'Daodan Studio in Dreamdiver' })
    await bench.getByRole('checkbox', { name: `Complete “${task}”` }).press('Space')
    await expectNoticeInReach(bench.locator('[data-stage-id="bench"]'), bench.getByRole('status', { name: 'Notices' }).locator('[data-part="root"]').first())
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today in Daodan')

    await page.goto('/theme-bench.html?theme=dreamdiver&app=dreamdiver&place=vault')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vault')
    await expect(bench.getByRole('button', { name: 'Hold to purge' })).toHaveCount(0)
    await bench.getByRole('button', { name: 'Reclaim 890 MB cache' }).click()
    const purge = page.getByRole('dialog', { name: 'Purge stale build cache?' })
    await purge.getByRole('button', { name: 'Purge cache' }).click()
    await expect(purge).toHaveCount(0)
    await expect(bench.getByText('Cache reclaimed')).toBeVisible()
  })

  await test.step('an order in Margin carries its own symbol, side and size', async () => {
    await page.goto('/theme-bench.html?theme=margin&app=margin&device=phone')
    const app = page.getByRole('group', { name: 'Margin Workstation in Margin' })
    await app.getByRole('button', { name: /BTCUSD/ }).click()
    await app.getByRole('button', { name: 'New order' }).click()
    const order = page.getByRole('dialog', { name: 'New order' })
    const level = async (name: string) => Number((await order.getByRole('definition').nth(name === 'Stop' ? 0 : 1).innerText()).replace(/[^\d.]/g, ''))
    expect(await level('Stop')).toBeLessThan(67_412)
    expect(await level('Stop')).toBeGreaterThan(60_000)
    expect(await level('Target')).toBeGreaterThan(67_412)
    await order.getByRole('button', { name: /^Sell/ }).click()
    await expect.poll(() => level('Stop')).toBeGreaterThan(67_412)
    await order.getByRole('spinbutton', { name: 'Size' }).press('ArrowUp')
    const slide = order.getByRole('slider', { name: 'Slide to sell 2.50 BTCUSD' })
    await expect(slide).toBeInViewport()
    await slide.press('End')
    await expect(app.getByText('Sold 2.50 BTCUSD')).toBeVisible()
    await expect(app.getByRole('button', { name: 'Undo' })).toHaveCount(0)
  })

  await test.step('client names in Brera wrap on a phone instead of being cut', async () => {
    await page.goto('/theme-bench.html?theme=brera&app=brera&device=phone&place=accounts')
    const name = page.getByText('Studio Legale Cordusio', { exact: true })
    await expect(name).toBeVisible()
    expect(await name.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0)
  })

  await test.step('Distinta updates the balance and restores keyboard focus after collection in Velina', async () => {
    await page.goto('/theme-bench.html?theme=velina')
    const app = page.getByRole('group', { name: 'Distinta in Velina' })
    const balance = app.getByRole('region', { name: 'Da incassare' })
    const invoice = app.getByRole('button', { name: /Fonderia Nord/ })
    await expect(balance).toContainText('12.850')
    await expect(balance.getByText(/12\.850/)).toHaveCSS('font-family', /IBM Plex Mono/)
    // The summary button names no invoice: nothing can be booked before one is chosen.
    const collect = app.getByRole('button', { name: 'Registra incasso' })
    await collect.press('Enter')
    const unnamed = app.getByRole('dialog', { name: 'Registra incasso' })
    await expect(unnamed.getByRole('combobox', { name: 'Fattura' })).toContainText('Scegli la fattura')
    await expect(unnamed.getByRole('button', { name: 'Conferma incasso' })).toBeDisabled()
    await unnamed.getByRole('combobox', { name: 'Fattura' }).click()
    await page.getByRole('option', { name: 'Teatro Nuovo' }).click()
    await expect(unnamed).toContainText('FT-086')
    await expect(unnamed.getByRole('button', { name: 'Conferma incasso' })).toBeEnabled()
    await page.keyboard.press('Escape')
    await expect(collect).toBeFocused()
    await invoice.press('Enter')
    const dialog = app.getByRole('dialog', { name: 'Registra incasso' })
    await expect(dialog).toContainText('FT-084')
    await dialog.getByRole('button', { name: 'Conferma incasso' }).press('Enter')
    await expect(app.getByRole('button', { name: /Cartiera del Lago/ })).toBeFocused()
    await expect(balance).toContainText('8.050')
    await app.getByRole('button', { name: 'Annulla', exact: true }).click()
    await expect(invoice).toBeVisible()
    await expect(balance).toContainText('12.850')
  })

  await test.step('Ritmo keeps tasks across schemes and undoes completion in Andante', async () => {
    await page.goto('/theme-bench.html?theme=corallo&app=corallo')
    const app = page.getByRole('group', { name: 'Ritmo in Andante' })
    await expect(page).toHaveURL(/theme=andante&app=andante/)
    const task = 'Prenotare la sala'
    const addTask = app.getByRole('button', { name: 'Aggiungi attività' })
    await expect(addTask).toHaveCSS('background-color', 'rgb(211, 51, 34)')
    await addTask.click()
    const editor = app.getByRole('dialog', { name: 'Nuova attività' })
    const title = editor.getByRole('textbox', { name: 'Attività' })
    // Esc leaves the draft where it was, «Annulla» discards it.
    await title.fill('Una bozza')
    await page.keyboard.press('Escape')
    await expect(editor).toBeHidden()
    await addTask.click()
    await expect(title).toHaveValue('Una bozza')
    await editor.getByRole('button', { name: 'Annulla' }).click()
    await addTask.click()
    await expect(title).toHaveValue('')
    await title.fill(task)
    await title.press('Enter')
    const box = app.getByRole('checkbox', { name: task })
    await expect(box).toBeVisible()
    await app.getByRole('button', { name: 'Tema scuro' }).click()
    await expect(app.locator('[data-theme="andante"]')).toHaveAttribute('data-scheme', 'dark')
    await expect(addTask).toHaveCSS('background-color', 'rgb(208, 67, 72)')
    await box.press('Space')
    await expect(box).toBeHidden()
    const notice = app.getByRole('status', { name: 'Notifiche' })
    await expect(notice).toContainText('Attività completata')
    await notice.getByRole('button', { name: 'Annulla' }).click()
    await expect(box).not.toBeChecked()
    await expect(box).toBeVisible()
    await app.getByRole('button', { name: /^Prossime/ }).click()
    for (const next of ['Ordinare le stampe', 'Portare i libri in biblioteca']) await app.getByRole('checkbox', { name: next }).press('Space')
    await app.locator('[data-slot="empty"]').getByRole('button', { name: 'Aggiungi attività' }).click()
    await expect(editor).toBeVisible()

    await page.goto('/?view=theme-corallo')
    await expect(page.getByRole('radiogroup', { name: 'Theme', exact: true }).getByRole('radio', { name: /Andante/ })).toHaveAttribute('aria-checked', 'true')
    const preview = page.getByRole('group', { name: 'Ritmo live preview' })
    const first = 'Rivedere le bozze del catalogo'
    await preview.getByRole('checkbox', { name: first }).press('Space')
    await page.getByRole('button', { name: 'Open comparison' }).click()
    const copy = page.locator('[data-stage-id="compare-secondary"]')
    await expect(copy.getByRole('checkbox').first()).toBeVisible()
    await expect(copy.getByRole('checkbox', { name: first })).toBeHidden()
    await preview.getByRole('button', { name: 'Annulla' }).click()
    await expect(copy.getByRole('checkbox', { name: first })).not.toBeChecked()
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
    await expectNoticeInReach(phazly.locator('[data-sample="theme-stage"]'), card)
    await notice.getByRole('button', { name: 'Annulla' }).click()
    await expect(phazly).toContainText('2 di 4 registrati')
    await phazly.getByRole('button', { name: 'Registra pasto' }).click()
    await page.getByRole('button', { name: 'Open comparison' }).click()
    await page.getByRole('combobox', { name: 'Comparison theme' }).click()
    await page.getByRole('option', { name: /Brera/ }).click()
    const other = page.getByRole('group', { name: 'Phazly in Brera' })
    await expect(other).toContainText('3 di 4 registrati')
    const accent = (stage: typeof phazly) => stage.locator('[data-sample="theme-stage"]').evaluate((el) => getComputedStyle(el).getPropertyValue('--color-accent'))
    expect(await accent(other)).not.toBe(await accent(phazly))
    const settings = page.getByRole('region', { name: 'Kinetic settings' })
    const iconSet = settings.getByRole('combobox', { name: 'Icon set' })
    const glyph = (stage: typeof phazly) => stage.locator('svg[data-glyph]').first()
    const colours = settings.getByRole('tab', { name: 'Colours' })
    const media = settings.getByRole('tab', { name: 'Icons & sound' })
    await expect(colours).toHaveAttribute('aria-selected', 'true')
    // Measured in view: `press` focuses the tab first, and focus brings a tab out of view into it, which is not a move.
    await colours.scrollIntoViewIfNeeded()
    const initialTab = await media.boundingBox()
    await colours.press('End')
    await expect(media).toHaveAttribute('aria-selected', 'true')
    expect(await media.boundingBox()).toEqual(initialTab)
    await expect(iconSet).toContainText('Phosphor')
    await iconSet.press('Enter')
    await expect(page.getByRole('option')).toHaveCount(15)
    await expect(page.getByRole('option', { name: /Phosphor/ })).toContainText('Default')
    await page.getByRole('option', { name: /coolicons/ }).click()
    await expect(iconSet).toBeFocused()
    await expect(glyph(phazly)).toHaveAttribute('data-glyph-sharp', '')
    await expect(glyph(other)).toHaveAttribute('data-glyph-sharp', '')
    await page.getByRole('button', { name: 'Hide comparison' }).click()
    await expect(phazly).toContainText('3 di 4 registrati')
    await expect(iconSet).toContainText('coolicons')
    await settings.getByRole('combobox', { name: 'Icon style' }).click()
    await page.getByRole('option', { name: /Filled/ }).click()
    await expect(glyph(phazly)).toHaveAttribute('data-glyph', 'fill')
    await colours.click()
    await settings.getByRole('combobox', { name: 'Palette', exact: true }).click()
    await page.getByRole('option', { name: 'Surf Blue' }).click()
    const popup = page.waitForEvent('popup')
    await page.getByRole('button', { name: 'Open full window' }).click()
    const bench = await popup
    await expect(bench.getByRole('toolbar', { name: 'Theme bench' })).toBeVisible()
    await bench.reload()
    expect(new URL(bench.url()).searchParams.get('iconVariant')).toBe('filled')
    await expect(glyph(bench.getByRole('group', { name: 'Phazly in Kinetic' }))).toHaveAttribute('data-glyph', 'fill')
    await expect.poll(() => accent(bench.getByRole('group', { name: 'Phazly in Kinetic' }))).toBe(await accent(phazly))
    await bench.close()
    await page.getByRole('button', { name: 'Reset Kinetic' }).click()
    await media.click()
    await expect(iconSet).toContainText('Phosphor')
    await expect(glyph(phazly)).toHaveAttribute('viewBox', '0 0 256 256')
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

  await test.step('a meal of the diary has the room of its density over its words, and no more', async () => {
    await page.goto('/theme-bench.html?theme=kinetic&app=kinetic&device=phone&place=diario')
    const meal = page.getByRole('list', { name: 'Pasti del diario' }).locator('[data-slot="item-row"]').first()
    await expect(meal).toBeVisible()
    const room = await meal.evaluate((row) => row.querySelector('[data-slot="item-row-title"]')!.getBoundingClientRect().top - row.getBoundingClientRect().top)
    expect(Math.round(room)).toBe(14)
  })

  await test.step('the examples agents copy keep the details, the counts and the claims on the same data', async () => {
    await page.goto('/canvas.html?source=tasks&screen=today')
    const tasks = page.getByRole('list', { name: 'Tasks to do' })
    const title = page.getByRole('textbox', { name: 'Title' })
    await expect(title).toHaveValue('Read the terms of the new contract')
    await tasks.getByRole('button', { name: /Ask the carpenter/ }).click()
    await expect(title).toHaveValue('Ask the carpenter for a quote')
    await page.getByRole('button', { name: 'New task' }).click()
    await expect(tasks.getByRole('listitem')).toHaveCount(4)
    await title.fill('Water the plants')
    await expect(tasks).toContainText('Water the plants')
    await page.getByRole('button', { name: 'Complete' }).click()
    await expect(tasks.getByRole('listitem')).toHaveCount(3)

    await page.goto('/canvas.html?source=mail&screen=inbox')
    const messages = page.getByRole('list', { name: 'Messages' })
    await messages.getByRole('button', { name: /Sofia/ }).click()
    await expect(page.getByText('sofia@example.com, to you')).toBeVisible()
    await page.getByRole('button', { name: 'Archive', exact: true }).last().click()
    await expect(messages.getByRole('listitem')).toHaveCount(3)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(messages.getByRole('listitem').nth(2)).toContainText('Sofia')

    await page.goto('/canvas.html?source=triage&screen=sort')
    await expect(page.getByText('3 of 12 sorted')).toBeVisible()
    await page.getByRole('button', { name: 'Looks good' }).click()
    await expect(title).toHaveValue('Send the slides to Priya')
    await expect(page.getByText('4 of 12 sorted')).toBeVisible()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(title).toHaveValue('Call the plumber about the leak')
    for (let left = 9; left > 0; left -= 1) await page.getByRole('button', { name: 'Looks good' }).click()
    await expect(page.getByText('Everything is sorted')).toBeVisible()
    await expect(page.locator('[data-slot="app-shell-content"]')).toBeFocused()
    await page.getByRole('button', { name: 'Write more down' }).click()
    await page.getByRole('textbox', { name: 'What is on your mind' }).fill('Buy stamps\n\nCall Marta')
    await page.getByRole('button', { name: 'Add items to triage' }).click()
    await expect(title).toHaveValue('Buy stamps')
    await expect(page.getByText('12 of 14 sorted')).toBeVisible()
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
  const choices = page.getByRole('radiogroup', { name: 'Choose a curated palette' })
  await expect(choices.getByRole('radio')).toHaveCount(4)
  await expect(choices).toBeInViewport({ ratio: 1 })
  const lightPreview = page.locator('[data-generator-preview="light"]')
  const darkPreview = page.locator('[data-generator-preview="dark"]')
  await expect(lightPreview).toBeInViewport({ ratio: 1 })
  await expect(darkPreview).toBeInViewport({ ratio: 1 })
  const surfaces = page.getByRole('button', { name: 'Surfaces and glass' })
  await expect(surfaces).toHaveAttribute('aria-expanded', 'false')
  const tryPalette = page.getByRole('button', { name: /^Try on / })
  await expect(tryPalette).toBeInViewport({ ratio: 1 })
  expect((await choices.boundingBox())!.y).toBeLessThan((await tryPalette.boundingBox())!.y)
  expect((await lightPreview.boundingBox())!.y).toBe((await darkPreview.boundingBox())!.y)
  const nitro = page.getByRole('radio', { name: 'Nitro Orange' })
  await nitro.click()
  await expect(nitro).toHaveAttribute('aria-checked', 'true')
  await expect(nitro.locator('[data-slot="palette-seed"]')).toHaveCSS('background-color', 'rgb(255, 106, 0)')
  const citrus = page.getByRole('radio', { name: 'Citrus' })
  await citrus.click()
  await expect(citrus.locator('[data-slot="palette-seed"]')).toHaveCSS('background-color', 'rgb(228, 253, 151)')
  await expect(page.getByRole('button', { name: 'Analyze Spot (Palette spot): #ff3927' })).toBeVisible()
  await citrus.press('ArrowRight')
  const mulberry = page.getByRole('radio', { name: 'Mulberry' })
  await expect(mulberry).toBeFocused()
  await expect(mulberry.locator('[data-slot="palette-seed"]')).toHaveCSS('background-color', 'rgb(50, 41, 47)')
  await page.getByRole('button', { name: 'Analyze Spot (Palette spot): #b24866' }).click()
  await expect(page.getByRole('tab', { name: 'Color generator' })).toBeFocused()
  await expect(page.getByRole('textbox', { name: /Hex colour/ })).toHaveValue('#B24866')
  await page.getByRole('tab', { name: 'Palettes', exact: true }).click()
  await expect(mulberry).toHaveAttribute('aria-checked', 'true')

  await surfaces.click()
  const finish = page.getByRole('group', { name: 'Surface material' })
  await finish.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(lightPreview.locator('[data-tint-material="glass"]')).toHaveCSS('backdrop-filter', /blur\(1\.5px\)/)
  await finish.getByRole('button', { name: 'Blur', exact: true }).click()
  await expect(lightPreview.locator('[data-tint-material="blur"]')).toHaveCSS('backdrop-filter', /blur\(18px\)/)
  await finish.getByRole('button', { name: 'Frosted' }).click()
  await expect(lightPreview.locator('[data-tint-material="frosted"]')).toHaveCSS('backdrop-filter', /blur\(28px\)/)
  await expect(lightPreview.locator('[data-tint-material="frosted"]')).toHaveCSS('background-color', /0\.78\)/)
  await page.emulateMedia({ forcedColors: 'active' })
  await expect(lightPreview.locator('[data-tint-material="frosted"]')).toHaveCSS('backdrop-filter', 'none')
  await page.emulateMedia({ forcedColors: 'none' })
  await surfaces.click()

  const browsePalettes = page.getByRole('button', { name: /^All \d+ palettes$/ })
  await browsePalettes.click()
  const allPalettes = page.getByRole('dialog', { name: 'All palettes' })
  const latte = allPalettes.getByRole('radio', { name: 'Cosmic Latte' })
  await latte.click()
  await expect(latte.locator('[data-slot="palette-seed"]')).toHaveCSS('background-color', 'rgb(74, 53, 40)')
  await allPalettes.getByRole('button', { name: 'Use Cosmic Latte' }).click()
  await expect(browsePalettes).toBeFocused()
  await expect(choices.getByRole('radio', { name: 'Cosmic Latte' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'base')
  await page.getByRole('combobox', { name: 'Target theme for palette preview' }).click()
  await page.getByRole('option', { name: 'Ashfall' }).click()
  await page.getByRole('button', { name: 'Try on Ashfall' }).click()

  await expect(page).toHaveURL(/view=theme-ashfall/)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'base')
  const palette = page.getByRole('combobox', { name: 'Palette', exact: true })
  await expect(palette).toContainText('Cosmic Latte')
  const frostedStage = page.locator('[data-region-materials~="card"]')
  await expect(frostedStage.first()).toBeAttached()
  await page.getByRole('button', { name: 'Reset Ashfall' }).click()
  await expect(page.getByRole('button', { name: 'Reset Ashfall' })).toBeFocused()
  await expect(palette).toContainText('Atlas Blue')
  await expect(frostedStage).toHaveCount(0)

  const app = page.getByRole('group', { name: 'Venti Workspace live preview' })
  await app.getByRole('button', { name: 'Opzioni' }).click()
  const name = app.getByRole('textbox', { name: 'Nome reparto' })
  await name.fill('Harbor Studio')
  await app.getByRole('button', { name: 'Avanti' }).click()
  await app.getByRole('button', { name: 'Indietro', exact: true }).click()
  await expect(name).toHaveValue('Harbor Studio')
  await app.getByRole('button', { name: 'Avanti' }).click()
  await app.getByRole('button', { name: 'Attiva reparto' }).click()
  // The setup ends on what it did, with the next thing to do, not on its first step again.
  await expect(app.getByText('Reparto «Harbor Studio» attivato')).toBeFocused()
  await app.getByRole('button', { name: 'Aggiungi un altro' }).click()
  await expect(name).toBeFocused()
  await expect(name).toHaveValue('')

  // Regional tinting in real Chromium CSS cascade: darker StatusBar (`StatusCell tone="success"`), darker TitleBar on
  // Dreamdiver's `frame="sheet"`, and darker Cards in Light mode paint opaque dark surfaces (winning over @layer
  // utilities) and hold WCAG >= 4.5:1.
  await page.goto('/?view=theme-dreamdiver')
  const anatomy = page.getByRole('group', { name: 'Dreamdiver desktop frame preview' })
  // The frame is the app's, not the theme's: every theme page starts from Workspace, so choose the sheet frame here.
  await page.getByRole('combobox', { name: 'Preview frame layout' }).click()
  await page.getByRole('option', { name: /Suite/ }).click()
  await page.getByRole('tab', { name: 'Surfaces', exact: true }).click()
  const surface = page.getByRole('combobox', { name: 'Surface', exact: true })
  const presetGroup = page.getByRole('group', { name: 'Region tonal preset' })
  for (const name of ['Status Bar', 'Title Bar', 'Cards']) {
    await surface.click()
    await page.getByRole('option', { name, exact: true }).click()
    await presetGroup.getByRole('button', { name: 'Darker', exact: true }).click()
  }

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
  await page.getByRole('tab', { name: 'Surfaces', exact: true }).click()
  await finish.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(anatomy.locator('[data-tint-region="card"]:not([data-tint])').first()).toHaveCSS('backdrop-filter', /blur\(1\.5px\)/)
})

test('Atlante keeps the report dark and its scan intact across pane changes', async ({ page }) => {
  await page.goto('/?view=theme-meridian')
  await expect(page.getByRole('group', { name: 'Atlante live preview' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Meridian')
  const launch = page.getByRole('link', { name: 'Open Atlante' })
  await expect(launch).toHaveAttribute('href', './atlante.html')
  // The address of a place opens its pane on a phone, where no column has room for it.
  await page.goto('/theme-bench.html?theme=meridian&app=meridian&device=phone&place=history')
  const history = page.getByRole('dialog')
  await expect(history.getByRole('heading', { name: 'Cronologia' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(history).toHaveCount(0)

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

  await page.setViewportSize({ width: 390, height: 844 })
  // The desktop report has a second “Risultati” button while the panes resize.
  const openReport = page.getByRole('region', { name: 'Mappa', exact: true }).getByRole('button', { name: 'Risultati', exact: true })
  await openReport.click()
  const results = page.getByRole('dialog')
  const search = results.getByRole('searchbox', { name: 'Cerca nei risultati' })
  await search.fill('Balmes')
  const pin = page.getByRole('group', { name: /Mappa di Barcellona/ }).locator('path').first()
  await expect.poll(async () => {
    const marker = (await pin.boundingBox())!
    return (await openReport.boundingBox())!.y - marker.y - marker.height
  }).toBeGreaterThan(0)
  const result = results.getByRole('button', { name: /Núvol Balmes/ })
  await result.click()
  const selected = results.getByRole('heading', { name: /Núvol Balmes/ })
  await expect(selected).toBeInViewport()
  await expect(page.getByRole('group', { name: /Mappa di Barcellona/ }).getByText(/Núvol Balmes/)).toBeInViewport()
  // A taller safe area raises the compact report above its nominal stop.
  await results.evaluate(node => node.style.setProperty('--safe-area-max-inset-bottom', '64px'))
  await expect(results).toHaveCSS('padding-bottom', '64px')
  const zoomOut = page.getByRole('button', { name: 'Riduci', exact: true })
  await expect.poll(async () => {
    const zoom = (await zoomOut.boundingBox())!
    return (await results.boundingBox())!.y - zoom.y - zoom.height
  }).toBeGreaterThan(0)
  await zoomOut.click()
  await page.getByRole('button', { name: 'Griglia' }).click()
  await expect(selected).toBeVisible()
  await results.getByRole('button', { name: 'Espandi Rapporto' }).click()
  await expect(search).toHaveValue('Balmes')
  await expect(result).toHaveAttribute('aria-current', 'true')
  await results.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(openReport).toBeFocused()
})

test.describe('phone flagship & R14 stability', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('theme-lab redirect, narrow BottomTabs labels, PillBar, and R14 still-frame checks pass', async ({ page }) => {
    test.slow()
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

    await test.step('customization keeps the current tab and surface controls in reach', async () => {
      const panel = page.getByRole('region', { name: 'Neo-Tokyo settings' })
      const surfaces = panel.getByRole('tab', { name: 'Surfaces', exact: true })
      const before = await surfaces.boundingBox()
      await surfaces.tap()
      await expect(panel.getByText('Shade', { exact: true })).toBeVisible()
      await panel.getByRole('slider', { name: 'Saturation' }).scrollIntoViewIfNeeded()
      await expect(panel.getByRole('slider', { name: 'Saturation' })).toBeInViewport({ ratio: 1 })
      expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
      await surfaces.scrollIntoViewIfNeeded()
      expect((await surfaces.boundingBox())!.x).toBe(before!.x)
      expect((await surfaces.boundingBox())!.width).toBe(before!.width)
    })

    await page.goto('/?view=theme-kinetic')
    const preview = page.getByRole('group', { name: 'Phazly live preview' })
    const add = preview.getByRole('button', { name: 'Aggiungi alimento o pasto' })
    await expect(add).toBeVisible()
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(preview.locator('[data-stage-id="example"]')).toHaveAttribute('lang', 'it')
    await expect(page.getByRole('group', { name: 'Kinetic desktop frame preview' })).toBeHidden()
    await add.tap({ position: { x: 30, y: 6 } })
    await expect(page.getByRole('dialog', { name: 'Aggiungi al diario' })).toBeVisible()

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
