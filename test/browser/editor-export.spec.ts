// Exercise the live editor and type-check the downloaded project against its own npm archive.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'playwright/test'
import { readZipEntries } from '../read-zip'

test('a live ribbon survives group edits and the editor ships the same tools in its download', async ({ context, page }, info) => {
  const editor = await context.newPage()
  await editor.goto('/run.html')
  const save = (group: string | null) => editor.evaluate((name) => {
    localStorage.setItem('sigrid-app-editor-1', JSON.stringify({
      name: 'Studio',
      settings: { sidebar: 'off', tabs: 'always', bottom: 'off', foot: 'off' },
      screens: [{ name: 'Home', details: 'on' }, {
        name: 'Activity',
        content: [{
          type: 'GenerativeSurface',
          props: {
            id: 'draft',
            code: 'root = Column([Button("Submit draft", "send", values={id:"42"}), Button("Cancel draft", "cancel"), Button("Unknown", "other")])',
            showEvent: true,
            routes: [
              { intent: 'send', confirm: 'Submit this draft?', action: 'say', said: 'Draft submitted' },
              { intent: 'cancel', action: 'say', said: 'Draft cancelled' },
            ],
          },
        }],
      }],
      shared: {
        bar: [
          name === 'Update'
            ? { type: 'FullscreenMenu', props: { id: 'places', label: 'Screens', layout: 'grid', transition: 'blinds' } }
            : { type: 'PlaceSwitcher', props: { id: 'places' } },
          { type: 'ToolbarSplitButton', props: { id: 'details', label: 'Details', action: 'details' } },
        ],
        tabs: [{ type: 'Ribbon', props: { id: 'tools', choices: [
          { group: 'File', label: 'Open', action: 'say' },
          ...(name ? [{ group: name, label: 'Refresh', action: 'say' }] : []),
        ] } }],
      },
    }))
  }, group)
  await save('View')
  await page.goto('/run.html?screen=activity')
  await expect(page.getByRole('button', { name: 'Details', exact: true })).toBeDisabled()
  await test.step('the run page restricts intents, routes each action and displays submitted data', async () => {
    await expect(page.getByRole('button', { name: 'Unknown', exact: true })).toBeDisabled()
    await page.getByRole('button', { name: 'Submit draft' }).click()
    const dialog = page.getByRole('dialog', { name: 'Submit this draft?' })
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(page.getByText('Draft submitted', { exact: true })).toBeVisible()
    await expect(page.getByText('send {"id":"42"}', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Cancel draft' }).click()
    await expect(page.getByText('Draft cancelled', { exact: true })).toBeVisible()
    await expect(page.getByText('cancel {}', { exact: true })).toBeVisible()
  })
  await page.getByRole('button', { name: 'Other formats' }).click()
  await page.getByRole('menuitem', { name: 'New file' }).click()
  await expect(page.getByText('New file')).toBeVisible()
  await page.getByRole('tab', { name: 'View' }).click()
  await save('Update')
  await expect(page.getByRole('tab', { name: 'Update', selected: true })).toBeVisible()
  await expect(page.getByRole('tabpanel').getByRole('button', { name: 'Refresh' })).toBeVisible()
  await save(null)
  await expect(page.getByRole('tab', { name: 'File', selected: true })).toBeVisible()
  await expect(page.getByRole('tab')).toHaveCount(1)
  await expect(page.getByRole('tabpanel').locator('[data-toolbar-nav][tabindex="0"]')).toHaveCount(1)

  await save('Update')
  await test.step('the chosen full-screen layout navigates to the same screens as the switcher', async () => {
    await page.getByRole('button', { name: 'Screens', exact: true }).click()
    const menu = page.getByRole('dialog', { name: 'Screens' })
    await expect(menu).toHaveAttribute('data-transition', 'blinds')
    await expect(menu.getByRole('navigation').locator('[aria-current="page"]')).toHaveText('Activity')
    await menu.getByRole('button', { name: 'Home' }).click()
    await expect(menu).toBeHidden()
    await expect(page.getByRole('button', { name: 'Details', exact: true })).toBeEnabled()
  })
  await editor.goto('/builder.html')
  await editor.getByRole('button', { name: 'Edit selected screen' }).click()
  await test.step('editor searches the same app examples as the showcase', async () => {
    const field = editor.getByLabel('Find a component')
    await field.fill('Airbnb prenotazione')
    const palette = editor.locator('.editor-palette')
    await expect(palette.getByTestId('drawer-item:MediaCard')).toBeVisible()
    await expect(palette.getByTestId('drawer-item:Board')).toHaveCount(0)
    await field.clear()
    await expect(palette.getByTestId('drawer-item:Board')).toBeVisible()
  })
  await test.step('the editor separates preset defaults from explicit overrides', async () => {
    await editor.getByText('Look', { exact: true }).click()
    const field = (name: string) => editor.getByRole('combobox', { name, exact: true })
    const choose = async (label: string, value: string) => {
      await field(label).click()
      await editor.getByRole('option', { name: value, exact: true }).click()
    }
    await choose('Theme', 'Ashfall')
    await expect(field('Row actions')).toContainText('Theme default · On hover or focus')
    await choose('Row actions', 'Always visible')
    await choose('Theme', 'Meridian')
    await expect(field('Row actions')).toHaveText('Always visible')
    await expect(field('Show summaries')).toContainText('Theme default · Only when closed')
    await choose('Show summaries', 'Always')
    await choose('Theme', 'Ashfall')
    await expect(field('Show summaries')).toHaveText('Always')
    await choose('Show summaries', 'Theme default · Always')
  })
  await editor.getByRole('button', { name: 'Export the app as source' }).click()
  const button = editor.getByRole('button', { name: 'Download the project' })
  await editor.route('**/sigrid.tgz', (route) => route.fulfill({ status: 503 }), { times: 1 })
  await button.click()
  await expect(editor.getByText(/Could not load the toolkit/)).toBeVisible()
  const pending = editor.waitForEvent('download')
  await button.click()
  const files = readZipEntries(readFileSync(await (await pending).path()))
  const main = files['studio/src/main.tsx']!.toString()
  expect(main).toContain("rowActions: 'visible'")
  expect(main).not.toContain('summaryWhen')
  const source = files['studio/src/App.tsx']!.toString()
  expect(source).toContain('<FullscreenMenu')
  expect(source).toContain('layout="grid"')
  expect(source).toContain('transition="blinds"')
  const dir = info.outputPath('studio')
  mkdirSync(join(dir, 'src'), { recursive: true })
  for (const path of ['src/main.tsx', 'src/App.tsx', 'src/app.css', 'tsconfig.json', 'package.json', 'sigrid.tgz']) {
    writeFileSync(join(dir, path), files[`studio/${path}`]!)
  }
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  expect(pkg.dependencies['@acaprino/sigrid']).toBe('file:./sigrid.tgz')
  // Extract only the locally built package. The project's other dependencies are already
  // installed at the repository root, so this check works without access to the registry.
  const installation = join(dir, 'node_modules', '@acaprino', 'sigrid')
  mkdirSync(installation, { recursive: true })
  execFileSync('tar', ['-xzf', 'sigrid.tgz', '--strip-components=1', '-C', installation], { cwd: dir })
  execFileSync(process.execPath, [join(process.cwd(), 'node_modules/typescript/bin/tsc'), '--noEmit'], { cwd: dir, stdio: 'inherit' })
})
