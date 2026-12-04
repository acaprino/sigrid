// The audit of a page as drawn (bin/page-audit.mjs, `sigrid-look`): the toolkit's own example apps pass it, and it
// finds what `sigrid-check` cannot see in the sources.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from 'playwright/test'
import { auditPage } from '../../bin/page-audit.mjs'

/** What an app would have to mend: the toolkit's own known shortfalls are counted apart. */
const found = async (page: Page, touch: boolean) => (await page.evaluate(auditPage, { touch })).findings.filter((finding) => !finding.known)

test('the example apps pass on a computer', async ({ page }) => {
  for (const url of ['/settings.html', '/?view=prototypes&device=desktop#examples-daylist']) {
    await page.goto(url)
    await expect(page.locator('[data-slot="app-shell"]').first()).toBeVisible()
    expect(await found(page, false), url).toEqual([])
  }
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('an example app passes, and what is off the scale by a class or by hand is found', async ({ page }) => {
    await page.goto('/settings.html')
    const main = page.locator('main').first()
    await expect(main).toBeVisible()
    expect(await found(page, true)).toEqual([])

    // Named classes off the scale (what `text-[15px]`, `font-bold` or `rounded-3xl` compute to), and one inline style.
    await main.evaluate((node) => {
      const sheet = document.createElement('style')
      sheet.textContent = [
        '.off-size { font-size: 15px }',
        '.off-weight { font-weight: 700 }',
        '.off-space { padding: 7px }',
        '.off-corner { border-radius: 30px; width: 120px; height: 120px }',
        '.off-ink { color: #bbb; background: #fff }',
        '.off-target { width: 20px; height: 20px; padding: 0; border: 0 }',
        '.off-room { width: 900px; height: 8px }',
      ].join('\n')
      document.head.append(sheet)
      const host = document.createElement('div')
      host.innerHTML = [
        '<p class="off-size">Fifteen</p>',
        '<p class="off-weight">Bold</p>',
        '<div class="off-space"><span>Seven</span></div>',
        '<div class="off-corner"></div>',
        '<p class="off-ink">Faint</p>',
        '<button type="button" class="off-target" aria-label="Small"></button>',
        '<div class="off-room"></div>',
        '<p style="margin-top: 12px">By hand</p>',
      ].join('')
      node.prepend(host)
      // What the toolkit counts while an app is made is not in a production build: its handles are stood in for.
      const handles = window as unknown as Record<string, unknown>
      handles['__sigridPrimaryActions'] = { conflicts: () => [{ region: node, buttons: ['Save', 'Send'] }] }
      handles['__sigridSurfaces'] = { conflicts: () => [{ kind: 'nested-card', card: node, offender: host }] }
    })
    const after = await found(page, true)
    expect([...new Set(after.map((finding) => finding.rule))].sort()).toEqual(['contrast', 'inline-style', 'one-primary', 'overflow', 'radius', 'spacing', 'surface-order', 'target-size', 'type-size', 'type-weight'])
    expect(after.find((finding) => finding.rule === 'type-size')).toMatchObject({ text: '15px', where: expect.stringContaining('«Fifteen»') })
  })
})

test('sigrid-look reports the views of a page and ends by what it found', async ({ baseURL }) => {
  const browser = process.env['SIGRID_LOOK_BROWSER'] ?? process.env['SIGRID_TEST_BROWSER']
  const run = spawnSync(process.execPath, [fileURLToPath(new URL('../../bin/sigrid-look.mjs', import.meta.url)), `${baseURL}/settings.html`, '--width', '390', '--json', ...(browser ? ['--browser', browser] : [])], { encoding: 'utf8' })
  expect(run.status, run.stdout + run.stderr).toBe(0)
  const report = JSON.parse(run.stdout)
  expect(report.views).toMatchObject([{ width: 390, scheme: 'light', touch: true }, { width: 390, scheme: 'dark', touch: true }])
  expect(report).toMatchObject({ pages: 1, errors: 0, warnings: 0 })
  expect(report.coverage.checked).toHaveLength(10)
})
