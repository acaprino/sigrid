// Per-component Playwright E2E suite for `CommandPalette`, `CommandMenubar`, `CommandToolbarItems`, `KeyHints`,
// `CommandsProvider`, `useCommand`, `useCommandPalette`, `useCommandKey`, and `useInteractionUndo` — supersedes
// the `CommandPalette`, `CommandsProvider`, and `useInteractionUndo` interactive suites in `test/interaction.test.tsx`.
import { expect, test, type Locator } from 'playwright/test'
import {
  clearInteractionEvents,
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  getInteractionEvents,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

const MOD = process.platform === 'darwin' ? 'Meta' : 'Control'

/**
 * Verifies 44px coarse-pointer touch targets in sections that include Ark UI `<Checkbox>` (whose visually-hidden
 * 1x1 `<input type="checkbox">` delegates touch hits to `[data-slot="checkbox-control"]`).
 */
async function expectUndoSectionTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not([type="hidden"]):not([type="checkbox"]):not(:disabled), [data-slot="checkbox-control"]:not([data-disabled])',
    )
    for (const el of targets) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      const after = getComputedStyle(el, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        issues.push(`${el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('CommandPalette, CommandMenubar, CommandToolbarItems, KeyHints, CommandsProvider and useInteractionUndo', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'command-palette')
  const telemetry = stage.getByTestId('command-palette-telemetry')
  const barSection = stage.getByTestId('command-bar-section')
  const undoSection = stage.getByTestId('command-undo-section')
  const nestedSection = stage.getByTestId('nested-palette-section')

  // Strictly one h1 per view.
  await expect(stage.locator('h1')).toHaveCount(1)

  await test.step('CommandMenubar, CommandToolbarItems and KeyHints stay synchronized with useCommand state', async () => {
    const menubar = barSection.getByRole('menubar', { name: 'Workspace commands menu', exact: true })
    const toolbar = barSection.getByRole('toolbar', { name: 'Workspace command bar', exact: true })
    const hints = barSection.getByRole('list', { name: 'Active shortcuts', exact: true })

    await expect(hints).toBeVisible()
    await expect(hints).toContainText('Commands')
    await expect(hints).toContainText('Sync document')
    await expect(hints).toContainText('Archive item')
    await expect(hints).toContainText('Show grid')
    await expect(hints).toContainText('Next region')
    await expect(hints).toContainText('F6')

    // Undeclared command ids render nothing in CommandToolbarItems and CommandMenubar.
    await expect(toolbar.getByRole('button', { name: 'Hidden' })).toHaveCount(0)

    // Toggle command (`view.grid`) synchronizes ToolbarButton `aria-pressed` and CommandMenubar checkbox.
    const gridTool = toolbar.getByRole('button', { name: 'Show grid', exact: true })
    // Under the default `ActionDisplay` (`'icons'`) the tool shows its icon; the command's label is its name and hint.
    await expect(gridTool).toHaveAttribute('data-action-display', 'icons')
    await expect(gridTool).toHaveAttribute('aria-pressed', 'false')
    await gridTool.click()
    await expect(gridTool).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('grid:true')

    const viewTrigger = menubar.getByRole('menuitem', { name: 'View', exact: true })
    await viewTrigger.click()
    const viewMenu = page.getByRole('menu', { name: 'View' })
    await expect(viewMenu).toBeVisible()
    await expect(viewMenu.getByRole('menuitemcheckbox', { name: /Show grid/ })).toHaveAttribute('aria-checked', 'true')

    // Choice submenu (`Density`) picks Compact and reflects radio selection.
    await viewMenu.getByRole('menuitem', { name: 'Density', exact: true }).click()
    const densitySub = page.locator('[data-slot="dropdown-menu-sub-content"]')
    await expect(densitySub).toBeVisible()
    await expect(densitySub.getByRole('menuitemradio', { name: 'Regular', exact: true })).toHaveAttribute('aria-checked', 'true')
    await densitySub.getByRole('menuitemradio', { name: 'Compact', exact: true }).click()
    await expect(viewMenu).toBeHidden()
    await expect(telemetry).toContainText('density:compact')

    // File menu shows destructive variant for `tone: 'delete'`, hides undeclared ids, and reflects `when={false}`.
    const fileTrigger = menubar.getByRole('menuitem', { name: 'File', exact: true })
    await fileTrigger.click()
    const fileMenu = page.getByRole('menu', { name: 'File' })
    await expect(fileMenu).toBeVisible()
    await expect(fileMenu.getByRole('menuitem')).toHaveCount(3)
    const deleteMenuItem = fileMenu.getByRole('menuitem', { name: /Delete item/ })
    await expect(deleteMenuItem).toHaveAttribute('data-variant', 'destructive')
    await page.keyboard.press('Escape')
    await expect(fileMenu).toBeHidden()

    // Disabling archive (`when={false}`) disables toolbar button and removes its shortcut from KeyHints.
    await barSection.getByRole('button', { name: 'Disable archive', exact: true }).click()
    await expect(toolbar.getByRole('button', { name: 'Archive item', exact: true })).toBeDisabled()
    await expect(hints).not.toContainText('Archive item')
    await barSection.getByRole('button', { name: 'Enable archive', exact: true }).click()
    await expect(toolbar.getByRole('button', { name: 'Archive item', exact: true })).toBeEnabled()
    await expect(hints).toContainText('Archive item')

    // Disabling delete disables it across toolbar, menubar, and registry palette.
    await barSection.getByRole('button', { name: 'Disable delete', exact: true }).click()
    await expect(toolbar.getByRole('button', { name: 'Delete item', exact: true })).toBeDisabled()
    await fileTrigger.click()
    await expect(fileMenu.getByRole('menuitem', { name: /Delete item/ })).toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Escape')
    await barSection.getByRole('button', { name: 'Enable delete', exact: true }).click()
  })

  await test.step('Registry CommandPalette opens via Mod+K and useCommandPalette, shows delete tone, checked state, links and runs commands', async () => {
    // `Mod+K` opens the registry-driven `CommandPalette` (`CommandsProvider` built-in `PALETTE_COMMAND`).
    await page.keyboard.press(`${MOD}+k`)
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(telemetry).toContainText('regOpen:true')

    const combobox = dialog.getByRole('combobox')
    await expect(combobox).toBeFocused()
    await expect(combobox).toHaveAttribute('placeholder', 'Type a command')

    // `tone: 'delete'` marks `data-destructive` on the row in the registry palette.
    const deleteOption = dialog.getByRole('option', { name: 'Delete item' })
    await expect(deleteOption).toHaveAttribute('data-destructive', '')

    // `checked: true` shows check indicator and links `aria-describedby` to Checked text.
    const gridOption = dialog.getByRole('option', { name: /Show grid/ })
    await expect(gridOption.locator('[data-slot="command-palette-check"]')).not.toHaveClass(/invisible/)
    const gridDescribedBy = await gridOption.getAttribute('aria-describedby')
    expect(gridDescribedBy).toBeTruthy()
    expect(await dialog.locator(`#${gridDescribedBy}`).textContent()).toBe('Checked')

    // Link command renders `[data-slot="command-palette-link"]` and closes cleanly when chosen.
    const docsOption = dialog.getByRole('option', { name: 'Workspace docs' })
    await expect(docsOption.locator('[data-slot="command-palette-link"]')).toBeVisible()
    await expectCleanAudit(page)
    await docsOption.click()
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('regOpen:false')
    await expect(telemetry).toContainText('docs:1')

    // `useCommandPalette().setOpen(true)` opens the same registry palette; Escape closes it and restores focus.
    const openRegistryBtn = barSection.getByRole('button', { name: 'Open registry palette', exact: true })
    await openRegistryBtn.click()
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(openRegistryBtn).toBeFocused()
  })

  await test.step('Async useCommand locks duplicates while busy, emits commit/reject events, and sync throws fail cleanly', async () => {
    const pickCheckbox = undoSection.getByRole('checkbox', { name: 'Pick', exact: true })
    await clearInteractionEvents(page)

    // Focus checkbox (control, not text field) and trigger async `doc.sync` via `'r'`.
    await pickCheckbox.focus()
    await page.keyboard.press('r')
    await expect(telemetry).toContainText('sync:1:true')

    // Duplicate `'r'` while in flight is ignored.
    await page.keyboard.press('r')
    await expect(telemetry).toContainText('sync:1:true')

    await undoSection.getByRole('button', { name: 'Resolve sync', exact: true }).click()
    await expect(telemetry).toContainText('sync:1:false')
    const afterCommit = await getInteractionEvents(page)
    expect(afterCommit.map((e) => [e.kind, e.tone, e.cue])).toEqual([
      ['start', 'commit', 'sync-count'],
      ['commit', 'commit', 'sync-count'],
    ])

    // Rejection clears busy state and emits reject without unhandled errors.
    await clearInteractionEvents(page)
    await pickCheckbox.focus()
    await page.keyboard.press('r')
    await expect(telemetry).toContainText('sync:2:true')
    await undoSection.getByRole('button', { name: 'Reject sync', exact: true }).click()
    await expect(telemetry).toContainText('sync:2:false')
    const afterReject = await getInteractionEvents(page)
    expect(afterReject.map((e) => [e.kind, e.tone])).toEqual([
      ['start', 'commit'],
      ['reject', 'reject'],
    ])

    // Resolving `false` refuses cleanly and emits reject.
    await clearInteractionEvents(page)
    await pickCheckbox.focus()
    await page.keyboard.press('r')
    await expect(telemetry).toContainText('sync:3:true')
    await undoSection.getByRole('button', { name: 'Refuse sync', exact: true }).click()
    await expect(telemetry).toContainText('sync:3:false')
    const afterRefuse = await getInteractionEvents(page)
    expect(afterRefuse.map((e) => e.kind)).toEqual(['start', 'reject'])

    // Synchronous throw (`doc.broken` via `'b'`) emits `start` + `reject` without crashing.
    await clearInteractionEvents(page)
    await pickCheckbox.focus()
    await page.keyboard.press('b')
    await expect(telemetry).toContainText('broken:1')
    const afterThrow = await getInteractionEvents(page)
    expect(afterThrow.map((e) => e.kind)).toEqual(['start', 'reject'])
  })

  await test.step('useInteractionUndo respects field vs checkbox key guards, retries failed async undo, supports Z shortcut and clears stale entries', async () => {
    const nameInput = undoSection.getByRole('textbox', { name: 'Name', exact: true })
    const pickCheckbox = undoSection.getByRole('checkbox', { name: 'Pick', exact: true })

    // Plain `'x'` typed in a text field stays in the field and does NOT run `doc.archive`.
    await nameInput.click()
    await page.keyboard.type('x')
    await expect(nameInput).toHaveValue('x')
    await expect(telemetry).toContainText('archive:0')
    await expect(undoSection.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0)

    // Plain `'x'` pressed on a checkbox runs `doc.archive` and offers Undo.
    await pickCheckbox.focus()
    await page.keyboard.press('x')
    await expect(telemetry).toContainText('archive:1')
    await expect(telemetry).toContainText('undoCount:1')
    await expect(undoSection.getByRole('button', { name: 'Undo', exact: true })).toBeVisible()

    // Duplicate Undo trigger while async undo is in flight is ignored.
    await undoSection.getByRole('button', { name: 'Undo last', exact: true }).click()
    await undoSection.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect(telemetry).toContainText('undoCalls:1')
    await expect(telemetry).toContainText('consumed:0')

    // Rejecting undo keeps entry available, shows alert, and relabels action to Retry.
    await clearInteractionEvents(page)
    await undoSection.getByRole('button', { name: 'Reject undo', exact: true }).click()
    await expect(undoSection.getByRole('alert')).toHaveText('Could not undo')
    await expect(undoSection.getByRole('button', { name: 'Try undo again', exact: true })).toBeVisible()
    await expect(telemetry).toContainText('consumed:0')
    expect((await getInteractionEvents(page)).at(-1)).toMatchObject({ kind: 'reject', tone: 'reject' })

    // Refusing undo (`false`) also keeps entry available for retry.
    await clearInteractionEvents(page)
    await undoSection.getByRole('button', { name: 'Try undo again', exact: true }).click()
    await undoSection.getByRole('button', { name: 'Refuse undo', exact: true }).click()
    await expect(undoSection.getByRole('button', { name: 'Try undo again', exact: true })).toBeVisible()
    expect((await getInteractionEvents(page)).at(-1)).toMatchObject({ kind: 'reject', source: 'pointer' })

    // Pressing `'z'` on checkbox runs undo via keyboard, resolves, consumes entry, and emits `undo`.
    await clearInteractionEvents(page)
    await pickCheckbox.focus()
    await page.keyboard.press('z')
    await expect(telemetry).toContainText('undoCalls:3')
    await undoSection.getByRole('button', { name: 'Resolve undo', exact: true }).click()
    await expect(telemetry).toContainText('consumed:1')
    await expect(telemetry).toContainText('undoCount:0')
    await expect(undoSection.getByRole('button', { name: 'Try undo again', exact: true })).toHaveCount(0)
    await expect(undoSection.getByRole('alert')).toHaveCount(0)
    expect((await getInteractionEvents(page)).at(-1)).toMatchObject({ kind: 'undo', source: 'keyboard' })

    // Clearing undo while an async attempt is in flight evicts immediately and ignores the late rejection.
    await pickCheckbox.focus()
    await page.keyboard.press('x')
    await expect(telemetry).toContainText('undoCount:1')
    await undoSection.getByRole('button', { name: 'Undo last', exact: true }).click()
    await undoSection.getByRole('button', { name: 'Clear undo', exact: true }).click()
    await expect(telemetry).toContainText('consumed:2')
    await expect(telemetry).toContainText('undoCount:0')
    await undoSection.getByRole('button', { name: 'Reject undo', exact: true }).click()
    await expect(undoSection.getByRole('alert')).toHaveCount(0)
  })

  await test.step('Explicit CommandPalette covers Mod+J (useCommandKey), recents, nested pages, Backspace vs Escape, deep fuzzy highlights, delete tone, and async pending/failed/done/reopen', async () => {
    // Open nested palette via `useCommandKey` (`Mod+J`).
    await page.keyboard.press(`${MOD}+j`)
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(telemetry).toContainText('nestedOpen:true')

    const input = dialog.getByRole('combobox')
    const footer = dialog.locator('[data-slot="command-palette-footer"]')

    // The row the arrows reached is seen on the dark card.
    for (const theme of ['base', 'ashfall']) {
      await setBenchState(page, { scheme: 'dark', theme })
      const [fill, card] = await dialog.evaluate((el) => [el.querySelector('[role="option"][data-highlighted], [role="option"][aria-selected="true"]')!, el].map((node) => getComputedStyle(node).backgroundColor))
      expect(await contrastOf(page, fill!, card!), `${theme}: the row reached on its card`).toBeGreaterThan(1.12)
    }
    await setBenchState(page, { scheme: 'light', theme: 'base' })

    // Recent section shows the nested command with its ancestor prefix before typing.
    await expect(dialog.getByText('Recent', { exact: true })).toBeVisible()
    await expect(dialog.getByRole('option', { name: /Move to….*Archive/ })).toBeVisible()
    await expect(dialog.getByRole('option', { name: 'Documentation' }).locator('[data-slot="command-palette-link"]')).toBeVisible()
    await expect(dialog.getByRole('option', { name: 'Purge cache' })).toHaveAttribute('data-destructive', '')

    // Footer reflects `Run` on leaf rows and switches to `Open` when highlighting a nested page.
    await expect(footer).toContainText('Run')
    await page.keyboard.press('ArrowDown') // New document
    await page.keyboard.press('ArrowDown') // Move to…
    await expect(footer).toContainText('Open')

    // Enter pushes nested page, renders breadcrumb chip, switches placeholder, and shows Back hint.
    await page.keyboard.press('Enter')
    await expect(input).toHaveAttribute('placeholder', 'Move to which folder?')
    const crumb = dialog.getByRole('button', { name: 'Back from Move to…', exact: true })
    await expect(crumb).toBeVisible()
    await expect(footer).toContainText('Back')
    await expect(dialog.getByRole('option')).toHaveText(['Inbox', 'Archive', /Team folders/])

    // Backspace on empty input pops back and lands on the parent row that opened the page.
    await page.keyboard.press('Backspace')
    await expect(crumb).toHaveCount(0)
    await expect(dialog.getByRole('option', { name: /Move to….*opens a page/ })).toHaveAttribute('aria-selected', 'true')

    // Pointer click on breadcrumb chip also pops back to the parent page.
    await page.keyboard.press('Enter')
    await expect(crumb).toBeVisible()
    await crumb.click()
    await expect(crumb).toHaveCount(0)
    await expect(dialog.getByRole('option', { name: /Move to….*opens a page/ })).toHaveAttribute('aria-selected', 'true')

    // Escape from inside a nested page closes the palette completely (pop vs close).
    await page.keyboard.press('Enter')
    await expect(crumb).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    // Reopen via button and verify deep fuzzy search highlights, camelCase initials, keyword match and empty clear.
    const reopenBtn = nestedSection.getByRole('button', { name: 'Open nested palette', exact: true })
    await reopenBtn.click()
    await expect(dialog).toBeVisible()

    await input.fill('arch')
    const archiveOption = dialog.getByRole('option', { name: /Move to….*Archive/ })
    await expect(archiveOption).toBeVisible()
    await expect(archiveOption.locator('b')).toHaveText(['Arch'])

    await input.fill('gc')
    const graphOption = dialog.getByRole('option', { name: 'GraphCanvas' })
    await expect(graphOption).toBeVisible()
    await expect(graphOption.locator('b')).toHaveText(['G', 'C'])

    await input.fill('nodes edges')
    await expect(dialog.getByRole('option', { name: 'GraphCanvas' })).toBeVisible()

    // A page two levels down, found by search from the root, opens with its ancestor: Backspace walks back up both.
    await input.fill('team folders')
    await expect(dialog.getByRole('option', { name: /Move to….*Team folders.*opens a page/ })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('button', { name: 'Back from Team folders', exact: true })).toBeVisible()
    await expect(dialog.getByRole('option')).toHaveText(['Design'])
    await page.keyboard.press('Backspace')
    await expect(dialog.getByRole('button', { name: 'Back from Move to…', exact: true })).toBeVisible()
    await expect(dialog.getByRole('option', { name: /Team folders/ })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Backspace')
    await expect(dialog.getByRole('button', { name: /^Back from/ })).toHaveCount(0)

    await input.fill('zzznomatch')
    await expect(dialog.getByText('No results for “zzznomatch”')).toBeVisible()
    await dialog.getByRole('button', { name: 'Clear the search', exact: true }).click()
    await expect(input).toHaveValue('')
    await expect(input).toBeFocused()

    // Async command: stays open while pending, marks failed on rejection & refusal, then shows done checkmark and closes on resolve.
    await input.fill('sync')
    await page.keyboard.press('Enter')
    const syncRow = dialog.getByRole('option', { name: /Sync workspace/ })
    await expect(syncRow).toHaveAttribute('data-state', 'pending')
    await expect(dialog.getByText('Running…', { exact: true })).toBeVisible()
    await expect(dialog.getByRole('listbox')).toHaveAttribute('aria-busy', 'true')

    await page.evaluate(() => window.dispatchEvent(new CustomEvent('bench:palette-async', { detail: 'reject' })))
    await expect(dialog).toBeVisible()
    await expect(syncRow).toHaveAttribute('data-state', 'failed')
    await expect(syncRow.locator('[data-slot="command-palette-failed"]')).toBeVisible()

    // Retry and refuse with `false`: stays open and marks failed again.
    await page.keyboard.press('Enter')
    await expect(syncRow).toHaveAttribute('data-state', 'pending')
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('bench:palette-async', { detail: 'false' })))
    await expect(dialog).toBeVisible()
    await expect(syncRow).toHaveAttribute('data-state', 'failed')

    // Retry and resolve: shows done checkmark, auto-closes after peak hold, and promotes Sync workspace to first in Recent.
    await page.keyboard.press('Enter')
    await expect(syncRow).toHaveAttribute('data-state', 'pending')
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('bench:palette-async', { detail: 'resolve' })))
    await expect(syncRow).toHaveAttribute('data-state', 'done')
    await expect(syncRow.locator('[data-slot="command-palette-done"]')).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('nestedOpen:false')

    await reopenBtn.click()
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('option').first()).toContainText('Sync workspace')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  await test.step('resizing across [720, 360, 240], light/dark, RTL and auditPage pass cleanly', async () => {
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('grid:true')
        await expect(telemetry).toContainText('density:compact')
        await expect(telemetry).toContainText('docs:1')
      },
    })
  })

  assertNoErrors()
})

test.describe('CommandPalette and Command menus on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, hidden phone key hints/footer, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'command-palette')
    const telemetry = stage.getByTestId('command-palette-telemetry')
    const barSection = stage.getByTestId('command-bar-section')
    const undoSection = stage.getByTestId('command-undo-section')
    const nestedSection = stage.getByTestId('nested-palette-section')

    // KeyHints is hidden on touch phones (`ON_PHONE_HIDDEN`).
    await expect(barSection.locator('[data-slot="key-hints"]')).toBeHidden()

    // Tap Grid toggle in CommandToolbarItems.
    const gridTool = barSection.getByRole('button', { name: 'Show grid', exact: true })
    await gridTool.tap()
    await expect(gridTool).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('grid:true')

    // Tap Open nested palette, verify footer hidden on phone, navigate into nested page and back via 44px breadcrumb.
    await nestedSection.getByRole('button', { name: 'Open nested palette', exact: true }).tap()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('[data-slot="command-palette-footer"]')).toBeHidden()
    await expectNoHorizontalOverflow(dialog)

    const moveOption = dialog.getByRole('option', { name: /Move to….*opens a page/ })
    const moveBox = (await moveOption.boundingBox())!
    expect(moveBox.height).toBeGreaterThanOrEqual(44)
    await moveOption.tap()

    const crumb = dialog.getByRole('button', { name: 'Back from Move to…', exact: true })
    await expect(crumb).toBeVisible()
    const crumbBox = (await crumb.boundingBox())!
    expect(crumbBox.height).toBeGreaterThanOrEqual(44)
    await expectCleanAudit(page, { touch: true })

    await crumb.tap()
    await expect(crumb).toHaveCount(0)
    await dialog.getByRole('option', { name: /New document/ }).tap()
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('nested:new')

    // Move focus off buttons before resting touch target and contrast audit.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(barSection, 44)
    await expectUndoSectionTouchTargets(undoSection, 44)
    await expectTouchTargets(nestedSection, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(barSection, 44)
    await expectUndoSectionTouchTargets(undoSection, 44)
    await expectTouchTargets(nestedSection, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(barSection, 44)
    await expectUndoSectionTouchTargets(undoSection, 44)
    await expectTouchTargets(nestedSection, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
