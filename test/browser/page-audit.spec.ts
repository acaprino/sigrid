// The audit of a page as drawn (bin/page-audit.mjs, `sigrid-look`): the toolkit's own example apps pass it, and it
// finds what `sigrid-check` cannot see in the sources.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from 'playwright/test'
import { auditPage } from '../../bin/page-audit.mjs'

/** What an app would have to mend: the toolkit's own known shortfalls are counted apart. */
const found = async (page: Page, touch: boolean) => (await page.evaluate(auditPage, {
  touch,
  // The showcase's own galleries draw each choice in that choice's theme (other radii than the page's): they are
  // drawings around the example app, not the app.
  ignore: [{ selector: '[data-gallery-option]', reason: 'A drawing of another theme, in the showcase around the example app' }],
})).findings.filter((finding) => !finding.known)

test('the example apps pass on a computer', async ({ page }) => {
  await page.goto('/settings.html')
  await expect(page.locator('[data-slot="app-shell"]').first()).toBeVisible()
  expect(await found(page, false), 'Settings').toEqual([])

  await test.step('the display specimens use the display step only for that role', async () => {
    await page.goto('/?view=typography')
    const display = page.locator('[data-type-sample]').first()
    await expect(display).toHaveCSS('font-size', '40px')
    expect(await found(page, false)).toEqual([])
    await display.evaluate(el => {
      const wrongRole = document.createElement('span')
      wrongRole.style.fontSize = '40px'
      wrongRole.textContent = 'Ordinary caption'
      el.after(wrongRole)
      el.style.fontSize = '41px'
    })
    expect((await found(page, false)).filter(f => f.rule === 'type-size')).toMatchObject([
      { text: '41px', where: expect.stringContaining('Field notes') },
      { text: '40px', where: expect.stringContaining('Ordinary caption') },
    ])
  })

  await test.step('the app fills the available width and keeps its viewport when the theme changes', async () => {
    await page.goto('/?view=theme-dreamdiver')
    const app = page.getByRole('group', { name: 'Daodan Studio live preview' })
    const stage = app.locator('[data-sample="theme-stage"]')
    await expect(stage).toBeVisible()
    expect(await found(page, false), 'Themes').toEqual([])
    // While the page docks or undocks its settings panel the stage is laid out again and has no box for a moment.
    const width = async () => (await stage.boundingBox())?.width ?? 0
    const initial = await width()
    expect(initial).toBeGreaterThan(1000)
    await page.setViewportSize({ width: 1920, height: 1080 })
    // Wide viewports dock the settings panel beside the preview while still widening the live preview.
    await expect.poll(width).toBeGreaterThan(initial + 80)
    await expect(stage).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 1440, height: 900 })
    const board = app.getByRole('button', { name: 'Board', exact: true })
    await board.click()
    const gallery = page.getByRole('radiogroup', { name: 'Theme', exact: true })
    const tiles = gallery.getByRole('radio')
    await expect(tiles).toHaveCount(10)
    await expect(gallery.getByRole('radio', { name: /Lume/ })).toBeVisible()
    // One row of ten. A scroll bar that takes room (WebKit's; headless Chromium hides its own) leaves the showcase just
    // under its widest size, and there the ten stand in two rows of five.
    const rows = await gallery.evaluate((el) => new Set(Array.from(el.children, (tile) => tile.getBoundingClientRect().top)).size)
    const bar = await gallery.evaluate((el) => { const pane = el.closest('main')!; return pane.offsetWidth - pane.clientWidth })
    expect(rows).toBe(bar > 0 ? 2 : 1)
    await expect(tiles.first()).toBeInViewport({ ratio: 1 })
    await expect(tiles.last()).toBeInViewport({ ratio: 1 })
    const dreamdiver = gallery.getByRole('radio', { name: /Dreamdiver/ })
    await expect(dreamdiver).toHaveAttribute('aria-checked', 'true')
    await dreamdiver.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page).toHaveURL(/view=theme-neotokyo/)
    await expect(gallery.getByRole('radio', { name: /Neo-Tokyo/ })).toBeFocused()
    await gallery.getByRole('radio', { name: /Kinetic/ }).click()
    await expect(page).toHaveURL(/view=theme-kinetic/)
    await expect(stage).toHaveAttribute('data-device', 'desktop')
    await expect(gallery.getByRole('radio', { name: /Kinetic/ })).toHaveAttribute('aria-checked', 'true')
    await expect(board).toHaveAttribute('aria-current', 'page')
    await expect.poll(width).toBe(initial)
    const frame = page.getByRole('group', { name: 'Kinetic desktop frame preview' })
    await frame.getByRole('button', { name: 'Vault', exact: true }).last().click()
    await expect(app.getByRole('button', { name: 'Vault', exact: true })).toHaveAttribute('aria-current', 'page')
    await page.goBack()
    await expect(board).toHaveAttribute('aria-current', 'page')
    await expect(gallery.getByRole('radio', { name: /Neo-Tokyo/ })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('tab', { name: 'Colours', exact: true })).toBeFocused()
  })

  await test.step('the wide Brera frame keeps its current and hovered sidebar rows readable', async () => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.goto('/?view=theme-brera')
    const frame = page.getByRole('group', { name: 'Brera desktop frame preview' })
    await frame.locator('[data-slot="nav-item"]:not([aria-current])').first().hover()
    expect((await found(page, false)).filter((finding) => finding.rule === 'contrast')).toEqual([])
  })

  await test.step('a full-width row keeps space around the title and trailing icon in each state', async () => {
    await page.setContent(`
      <style>
        section { width: 204px; padding: 12px }
        button { border: 0; padding: 4px 0; background: transparent }
        .row { display: flex; width: 100%; text-align: start; align-items: center }
        .row span { flex: 1; min-width: 0 }
        .row small { display: block }
        .row:hover, .row:focus-visible, .row:active, .row[aria-pressed=true] { background: #ddd }
        .padded { padding-inline: 8px }
      </style>
      <section>
        <button data-slot="button" data-size="inline" data-variant="ghost" data-icon-side="end" class="row">
          <span>Updated booking with a long title<small>Done</small></span><svg width="16" height="16" aria-hidden="true"></svg>
        </button>
        <button data-slot="button" data-size="inline" data-variant="ghost">Copy</button>
        <p>In a sentence <span><button data-slot="button" data-size="inline" data-variant="ghost">Copy</button></span></p>
        <button data-slot="button" data-size="inline" data-variant="link" class="row">In prose</button>
        <button data-slot="button" class="row"><span class="padded">Nested padding</span></button>
        <button data-slot="button" class="row" aria-label="Icon"><svg width="16" height="16"></svg></button>
        <button class="row" data-slot="media-card" style="background:#ddd"><span>Cover caption</span></button>
        <button class="row" id="custom">Custom action</button>
      </section>
    `)
    const row = page.getByRole('button', { name: /Updated booking/ })
    const gaps = async () => (await found(page, false)).filter(f => f.rule === 'row-padding')
    const failure = { where: expect.stringContaining('Updated booking'), text: 'start 0px, end 0px' }
    expect(await gaps()).toMatchObject([failure])
    await row.hover()
    await expect(row).toHaveCSS('background-color', 'rgb(221, 221, 221)')
    expect(await gaps()).toMatchObject([failure])
    const ignored = await page.evaluate(auditPage, { ignore: [{ rule: 'row-padding', selector: '[data-size="inline"]' }] } as const)
    expect(ignored.findings.some(f => f.rule === 'row-padding')).toBe(false)
    await row.evaluate(el => { el.setAttribute('dir', 'rtl'); el.style.paddingInlineStart = '8px' })
    expect(await gaps()).toMatchObject([{ ...failure, text: 'start 8px, end 0px' }])
    await row.evaluate(el => { el.classList.add('padded'); el.dataset.size = 'sm' })
    await page.mouse.move(400, 200)
    await page.keyboard.press('Tab')
    await expect(row).toBeFocused()
    expect(await gaps()).toEqual([])
    await row.hover()
    await page.mouse.down()
    expect(await gaps()).toEqual([])
    await page.mouse.up()
    await row.evaluate(el => el.setAttribute('aria-pressed', 'true'))
    await page.locator('#custom').hover()
    expect(await gaps()).toMatchObject([{ where: expect.stringContaining('Custom action') }])
    const off = await page.evaluate(auditPage, { rules: { 'row-padding': 'off' } } as const)
    expect(off.checked).not.toContain('row-padding')
    expect(off.findings.some(f => f.rule === 'row-padding')).toBe(false)
  })
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('an example app passes, and what is off the scale by a class or by hand is found', async ({ page }) => {
    await page.goto('/theme-bench.html?theme=andante&device=phone')
    await expect(page.getByRole('button', { name: 'Aggiungi attività' })).toBeVisible()
    expect(await found(page, true)).toEqual([])

    await page.goto('/settings.html')
    const main = page.locator('main').first()
    await expect(main).toBeVisible()
    expect(await found(page, true)).toEqual([])

    // The starter uses Ashfall. Its quiet controls must follow the preset's radii, also in a scoped theme.
    await main.evaluate((node) => {
      const group = document.createElement('div')
      group.dataset.chrome = 'quiet'
      group.style.setProperty('--radius-sm', '6px')
      group.style.setProperty('--radius-md', '8px')
      group.style.setProperty('--radius-lg', '10px')
      group.innerHTML = '<button data-slot="nav-item">Start</button><button data-slot="item-row">Step</button>' +
        '<div data-slot="toggle-group"><button data-slot="toggle-group-item">English</button></div>'
      node.append(group)
    })
    const controls = main.locator('[data-chrome="quiet"]').last()
    await expect(controls.locator('[data-slot="nav-item"]')).toHaveCSS('border-radius', '8px')
    await expect(controls.locator('[data-slot="item-row"]')).toHaveCSS('border-radius', '8px')
    await expect(controls.locator('[data-slot="toggle-group"]')).toHaveCSS('border-radius', '8px')
    await expect(controls.locator('[data-slot="toggle-group-item"]')).toHaveCSS('border-radius', '6px')
    await controls.evaluate((element) => element.remove())

    // Named classes off the scale (what `text-[15px]`, `font-bold` or `rounded-3xl` compute to), and one inline style.
    await main.evaluate((node) => {
      const sheet = document.createElement('style')
      sheet.textContent = [
        '.off-size { font-size: 15px }',
        '.off-leading { font-size: 20px; line-height: 1.2 }',
        '.off-weight { font-weight: 700 }',
        // 6px is on the old 2px half step and off the scale of space.
        '.off-space { padding: 6px }',
        '.off-corner { border-radius: 30px; width: 120px; height: 120px }',
        '.off-ink { color: #bbb; background: #fff }',
        '.off-target { width: 20px; height: 20px; padding: 0; border: 0 }',
        '.off-room { width: 900px; height: 8px }',
        // A label on three lines in a 36px button that hides the rest, two buttons laid over each other, and a button
        // cut by a box that hides what overflows it.
        '.off-label { width: 64px; height: 36px; overflow: hidden; font-size: 14px }',
        '.off-pair button { width: 64px; height: 40px; font-size: 14px }',
        '.off-pair button + button { margin-inline-start: -32px }',
        '.off-cut { height: 20px; overflow: hidden }',
        '.off-cut button { width: 64px; height: 40px; font-size: 14px }',
        '.off-group-row { padding-inline: 12px }',
      ].join('\n')
      document.head.append(sheet)
      const host = document.createElement('div')
      host.innerHTML = [
        '<p class="off-size">Fifteen</p>',
        '<h2 class="off-leading">First<br>Second<br>Third</h2>',
        '<h2 class="off-leading">Short <em>two</em><br>lines</h2>',
        '<p class="off-weight">Bold</p>',
        '<div class="off-space"><span>Six</span></div>',
        '<div class="off-corner"></div>',
        '<p class="off-ink">Faint</p>',
        '<button type="button" class="off-target" aria-label="Small"></button>',
        '<div class="off-room"></div>',
        '<p style="margin-top: 12px">By hand</p>',
        '<button type="button" class="off-label">A label that wraps</button>',
        '<div class="off-pair"><button type="button">Under</button><button type="button">Over</button></div>',
        '<div class="off-cut"><button type="button">Cut</button></div>',
        '<div role="group" aria-labelledby="off-grp-h"><div id="off-grp-h">OffGroup</div><div role="option" class="off-group-row">Row</div></div>',
        '<div data-slot="sidebar"><div data-slot="sidebar-header"><span>OffHeader</span></div><nav data-slot="sidebar-nav"><ul><li data-slot="nav-item-row"><button type="button" data-slot="nav-item" class="off-group-row"><span data-slot="nav-item-icon">I</span>NavRow</button></li></ul></nav></div>',
      ].join('')
      node.prepend(host)
      // What the toolkit counts while an app is made is not in a production build: its handles are stood in for.
      const handles = window as unknown as Record<string, unknown>
      handles['__sigridPrimaryActions'] = { conflicts: () => [{ region: node, buttons: ['Save', 'Send'] }] }
      handles['__sigridSurfaces'] = { conflicts: () => [{ kind: 'nested-card', card: node, offender: host }] }
    })
    const after = await found(page, true)
    expect([...new Set(after.map((finding) => finding.rule))].sort()).toEqual(['clipped-content', 'clipped-text', 'contrast', 'group-align', 'inline-style', 'one-primary', 'overflow', 'overlap', 'radius', 'spacing', 'surface-order', 'target-size', 'type-leading', 'type-size', 'type-weight'])
    expect(after.filter(f => f.rule === 'type-leading')).toMatchObject([{ text: '1.2', where: expect.stringContaining('First') }])
    expect(after.find((finding) => finding.rule === 'type-size')).toMatchObject({ text: '15px', where: expect.stringContaining('«Fifteen»') })
    expect(after.find((finding) => finding.rule === 'spacing' && finding.where.includes('«Six»'))).toMatchObject({ text: 'padding-top: 6px' })
    expect(after.find((finding) => finding.rule === 'group-align' && finding.where.includes('«OffGroup»'))).toMatchObject({ text: '12px before row content' })
    expect(after.find((finding) => finding.rule === 'group-align' && finding.where.includes('«OffHeader»'))).toMatchObject({ text: '12px before row content' })
    // The one under is named, with the one on top; the cut is said in the box that makes it.
    expect(after.find((finding) => finding.rule === 'overlap')).toMatchObject({ where: expect.stringContaining('«Under»'), text: expect.stringContaining('«Over»') })
    expect(after.find((finding) => finding.rule === 'clipped-content')).toMatchObject({ where: expect.stringContaining('«Cut»'), text: expect.stringMatching(/^20px past/) })

    // Base-engine `typeScale: 'expressive'` (`data-type-scale="expressive"`): admits 17px, 22px and weight 700, while still flagging off-scale sizes (e.g. 23px).
    await main.evaluate((node) => {
      const box = document.createElement('div')
      box.setAttribute('data-type-scale', 'expressive')
      box.innerHTML = '<p class="k-ok">ExpressiveOk</p><p class="k-bad">ExpressiveBad</p>'
      const s = document.createElement('style')
      s.textContent = '.k-ok { font-size: 22px; font-weight: 700 } .k-bad { font-size: 23px }'
      document.head.append(s)
      node.append(box)
    })
    const withExpressive = await found(page, true)
    expect(withExpressive.some((f) => f.where.includes('«ExpressiveOk»'))).toBe(false)
    expect(withExpressive.some((f) => f.rule === 'type-size' && f.text === '23px' && f.where.includes('«ExpressiveBad»'))).toBe(true)
  })
})

test('sigrid-look reports the views of a page, ends by what it found, and starts and stops the app it is given', async ({ baseURL, browserName }) => {
  // The command opens a browser of its own on a fixed port: it runs once, with the Chromium project.
  test.skip(browserName !== 'chromium', 'sigrid-look drives its own Chromium, the same in every project')
  const browser = process.env['SIGRID_LOOK_BROWSER'] ?? process.env['SIGRID_TEST_BROWSER']
  const look = fileURLToPath(new URL('../../bin/sigrid-look.mjs', import.meta.url))
  const run = spawnSync(process.execPath, [look, `${baseURL}/settings.html`, '--width', '390', '--json', ...(browser ? ['--browser', browser] : [])], { encoding: 'utf8' })
  expect(run.status, run.stdout + run.stderr).toBe(0)
  const report = JSON.parse(run.stdout)
  expect(report.views).toMatchObject([{ width: 390, scheme: 'light', touch: true }, { width: 390, scheme: 'dark', touch: true }])
  expect(report).toMatchObject({ pages: 1, errors: 0, warnings: 0 })
  expect(report.views[0].checked).toContain('target-size')
  expect(report.coverage.checked).toContainEqual(expect.stringContaining('(target-size)'))
  expect(report.coverage.disabled).toEqual([])

  // With `--serve` it starts the app itself where the page does not answer yet, and stops what it started.
  const port = 5391
  const served = `http://127.0.0.1:${port}/`
  const fixture = [
    "require('node:http').createServer((q, s) => {",
    "  s.setHeader('content-type', 'text/html')",
    "  if (q.url === '/missing') return s.writeHead(404).end('<p>Not found</p>')",
    "  if (q.url === '/empty') return s.end('<body></body>')",
    "  if (q.url === '/small') return s.end('<style>button{font-size:15px}</style><button data-slot=graph-add>1</button>')",
    "  s.end('<!doctype html><title>t</title><p>Served</p>')",
    `}).listen(${port}, '127.0.0.1')`,
  ].join(';')
  const serve = `"${process.execPath}" -e "${fixture}"`
  const own = spawnSync(process.execPath, [look, served, '--serve', serve, '--width', '1440', '--scheme', 'light', '--json', ...(browser ? ['--browser', browser] : [])], { encoding: 'utf8' })
  expect(own.status, own.stdout + own.stderr).toBe(0)
  expect(JSON.parse(own.stdout).views).toMatchObject([{ page: served, width: 1440 }])
  await expect(fetch(served)).rejects.toThrow()
  // A view with known and new findings, a missing route and a blank render must remain distinguishable in one audit.
  const audit = fileURLToPath(new URL('../../bin/sigrid-audit.mjs', import.meta.url))
  const combined = spawnSync(process.execPath, [
    audit, 'agents/starter/src', '--url', `${served}small`, '--url', `${served}missing`, '--url', `${served}empty`,
    '--serve', serve, '--width', '390', '--scheme', 'light', '--json', ...(browser ? ['--browser', browser] : []),
  ], { encoding: 'utf8' })
  expect(combined.status, combined.stdout + combined.stderr).toBe(1)
  const result = JSON.parse(combined.stdout)
  expect(result.passed).toBe(false)
  expect(result.scorecard['browser-look'].status).toBe('fail')
  expect(result.browser.views).toMatchObject([
    { httpStatus: 200, elements: 1 }, { httpStatus: 404, elements: 0, checked: [] }, { httpStatus: 200, elements: 0, checked: [] },
  ])
  expect(result.browser.knownFindings).toContainEqual(expect.objectContaining({ rule: 'target-size', views: ['390px light'] }))
  expect(result.browser.coverage.notChecked).toContainEqual(expect.stringContaining('HTTP 404'))
  expect(result.findings).toEqual([
    expect.objectContaining({ rule: 'type-size', where: expect.stringContaining('graph-add'), views: ['390px light'] }),
    expect.objectContaining({ rule: 'http-status', views: ['390px light'] }),
    expect.objectContaining({ rule: 'empty-page', views: ['390px light'] }),
  ])
  await expect(fetch(served)).rejects.toThrow()
  // One unreachable page must not erase the measurements from the reachable one.
  const partial = spawnSync(process.execPath, [
    audit, 'agents/starter/src', '--url', `${baseURL}/settings.html`, '--url', served, '--no-serve',
    '--width', '390', '--scheme', 'dark', '--json', ...(browser ? ['--browser', browser] : []),
  ], { encoding: 'utf8' })
  expect(partial.status, partial.stdout + partial.stderr).toBe(2)
  const interrupted = JSON.parse(partial.stdout)
  expect(interrupted).toMatchObject({ passed: false, browser: { incomplete: true } })
  expect(interrupted.browser.views[0].elements).toBeGreaterThan(0)
  expect(interrupted.findings).toContainEqual(expect.objectContaining({ file: served, rule: 'page-load' }))

  // A command that ends before the page answers is said, with what it wrote.
  const dead = spawnSync(process.execPath, [look, served, '--serve', `"${process.execPath}" -e "console.error('no such script'); process.exit(3)"`, ...(browser ? ['--browser', browser] : [])], { encoding: 'utf8' })
  expect(dead).toMatchObject({ status: 2, stderr: expect.stringMatching(/ended \(code 3\)[^]*no such script/) })
})
