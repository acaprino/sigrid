// Per-component Playwright E2E suite for lists & hierarchical navigation:
// `ItemGroup`, `ItemList`, `ItemRow` (selection, ledger, facts, figures, control, actions, keyboard nav),
// `SwipeRow` (real horizontal swipe past `SWIPE_ROW_THRESHOLD_PX`, bounce-back & keyboard fallback),
// `OverflowList` (inline wide -> dynamic `+N` Popover folding at 360px/240px), `HubGrid`, `OnThisPage`,
// `SwipePager` (buttons, dots, keyboard & scroll-swipe), `Tree` (nested branches, click/keyboard nav & 240px indent),
// `VirtualList` (500-item DOM windowing & deep scroll click), `ReorderList` (keyboard Space/Arrows/Escape & pointer drag),
// plus live responsive sweep, RTL mirroring, and 390px touch mobile adaptivity.
import { expect, test, type Locator, type Page } from 'playwright/test'
import { RULES } from '../../../bin/page-audit.mjs'
import {
  escapeLayer,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  setDensity,
  setStageWidth,
  touchSwipe,
  waitFrames,
} from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'

/** Mirrors `SWIPE_ROW_THRESHOLD_PX` exported by `src/components/item-list.tsx`. */
const SWIPE_ROW_THRESHOLD_PX = 80

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/** Counts distinct visual column tracks in the first row of a CSS Grid container. */
async function countGridColumns(items: Locator): Promise<number> {
  return items.evaluateAll((els) => {
    const rects = els.map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0)
    if (rects.length === 0) return 0
    const firstTop = Math.min(...rects.map((r) => r.top))
    return rects.filter((r) => Math.abs(r.top - firstTop) <= 4).length
  })
}

/** Verifies 44px touch height on non-button list/index targets (`treeitem`, `OnThisPage` anchors) on coarse pointers. */
async function expectListLinkTouchHeights(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      '[role="treeitem"]:not([aria-disabled="true"]), [data-slot="on-this-page"] a[href]',
    )
    for (const el of targets) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      if (rect.height < min - 0.5) {
        issues.push(`${el.textContent?.trim() ?? el.tagName} (${Math.round(rect.width)}x${Math.round(rect.height)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Tree/OnThisPage touch targets shorter than ${minPx}px`).toEqual([])
}

test('Only the pressed Tree branch and ItemGroup reveal their children while arrow keys stay immediate', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'lists-tree', { motion: 'premium' })
  const tree = stage.getByRole('tree', { name: 'Project files', exact: true })
  const branch = tree.getByRole('treeitem', { name: 'Components', exact: true })
  const revealed = tree.locator('[data-slot="tree-group"][data-reveal]')
  await expect(revealed).toHaveCount(0)
  await branch.click()
  await expect(revealed).toHaveCount(1)
  await expect(revealed.getByText('tree.tsx', { exact: true })).toBeVisible()
  await branch.press('ArrowLeft')
  await expect(branch).toBeFocused()
  await expect(revealed).toHaveCount(0)
  await branch.press('ArrowRight')
  await expect(revealed).toHaveCount(0)
  await branch.press('ArrowRight')
  await expect(tree.getByRole('treeitem', { name: 'tree.tsx', exact: true })).toBeFocused()

  const group = stage.getByRole('button', { name: /Active queue/ })
  const rows = stage.locator('[data-slot="item-group"]', { hasText: 'Active queue' }).locator('[data-slot="item-group-rows"]')
  await group.click()
  await expect(rows).toHaveAttribute('inert', '')
  await expect(rows).toHaveAttribute('data-reveal', '')
  await group.press('Space')
  await expect(rows).toBeVisible()
  await expect(rows).not.toHaveAttribute('data-reveal')
  assertNoErrors()
})

test('A moving ItemList brings added rows in one after the other, holds a removed row\'s room, leaves to the swiped side and gives a row back mid-exit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'lists-tree', { motion: 'premium' })
  const section = stage.getByTestId('moving-list-section')
  const list = section.getByRole('list', { name: 'Moving list', exact: true })
  await section.scrollIntoViewIfNeeded()
  const row = (title: string) => list.locator(':scope > li').filter({ hasText: title })
  const leaving = list.locator(':scope > li[data-slot="item-exit"]')

  /** Samples the list every frame until no row is leaving: what a leaving row and the added rows looked like. */
  const watch = () =>
    list.evaluate(
      (ul) =>
        new Promise<{ added: number[][]; heldRoom: boolean; firstX: number | null; leftmost: number; ms: number }>((done) => {
          const start = performance.now()
          const out = { added: [] as number[][], heldRoom: false, firstX: null as number | null, leftmost: Infinity, ms: 0 }
          const frame = () => {
            const rows = [...ul.children] as HTMLElement[]
            out.added.push(rows.filter((li) => /Added/.test(li.textContent ?? '')).map((li) => Number(getComputedStyle(li).opacity)))
            const exit = rows.find((li) => li.dataset.slot === 'item-exit')
            const inner = exit?.firstElementChild
            if (exit && inner) {
              const words = getComputedStyle(inner)
              const x = inner.getBoundingClientRect().left - exit.getBoundingClientRect().left
              out.firstX ??= x
              out.leftmost = Math.min(out.leftmost, x)
              if (Number(words.opacity) === 0 && exit.getBoundingClientRect().height > 30) out.heldRoom = true
            }
            const elapsed = performance.now() - start
            if ((exit || elapsed < 300) && elapsed < 3000) requestAnimationFrame(frame)
            else done({ ...out, ms: elapsed })
          }
          requestAnimationFrame(frame)
        }),
    )

  await test.step('rows added together come in one after the other; the rows there at load stay still', async () => {
    await expect(list.locator(':scope > li[style]')).toHaveCount(0)
    const watching = watch()
    await section.getByRole('button', { name: 'Add two', exact: true }).click()
    const { added } = await watching
    const firstFrames = added.filter((frame) => frame.length === 2)
    expect(firstFrames[0]![0]!, 'the first added row starts faded').toBeLessThan(1)
    expect(firstFrames.some(([first, second]) => second! < first!), 'the second added row comes after the first').toBe(true)
    await expect(row('Added 2')).toHaveCSS('opacity', '1')
  })

  await test.step('a row that can be swiped has the ground it lies on, on the page and on a card, in both schemes', async () => {
    const ground = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor)
    const card = section.locator('[data-slot="item-group-rows"][data-variant="raised"]')
    for (const scheme of ['dark', 'light'] as const) {
      await setBenchState(page, { scheme })
      await expect.poll(async () => (await ground(card.locator('[data-slot="item-row-swipe-fg"]'))) === (await ground(card))).toBe(true)
    }
    const onPage = list.locator('[data-slot="item-row-swipe-fg"]').first()
    const paper = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('div'))
      probe.style.background = 'var(--color-paper)'
      const colour = getComputedStyle(probe).backgroundColor
      probe.remove()
      return colour
    })
    expect(await ground(onPage)).toBe(paper)
    // Only the swipe acts on these rows: a press does nothing, so the pointer over one and a press on it show nothing.
    const still = list.locator('[data-slot="item-row"]').first()
    const box = await requireBox(still)
    const rest = await ground(still)
    await page.mouse.move(box.x + 40, box.y + box.height / 2)
    await waitFrames(page, 2)
    expect(await ground(still)).toBe(rest)
    await page.mouse.down()
    await waitFrames(page, 2)
    expect(await ground(still)).toBe(rest)
    await page.mouse.up()
    await page.mouse.move(0, 0)
  })

  await test.step('a removed row leaves inert, holds its empty room, then closes up', async () => {
    const below = await requireBox(row('Book the train'))
    const watching = watch()
    await section.getByRole('button', { name: 'Remove Call the bank', exact: true }).click()
    await expect(leaving).toHaveCount(1)
    await expect(leaving).toHaveAttribute('inert', '')
    await expect(leaving).toHaveAttribute('aria-hidden', 'true')
    const { heldRoom, leftmost, ms } = await watching
    expect(heldRoom, 'the faded row kept its room for the hold').toBe(true)
    expect(leftmost, 'with no swipe the words leave toward the left').toBeLessThan(-4)
    expect(ms, 'leave, hold and close take their time').toBeGreaterThan(400)
    await expect(leaving).toHaveCount(0)
    expect((await requireBox(row('Book the train'))).y).toBeLessThan(below.y - 30)
  })

  await test.step('Undo during the exit gives the same row back once, live and focusable', async () => {
    await section.getByRole('button', { name: 'Remove Water the plants', exact: true }).click()
    await expect(leaving).toHaveCount(1)
    await page.waitForTimeout(200)
    await section.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect(leaving).toHaveCount(0)
    await expect(row('Water the plants')).toHaveCount(1)
    await expect(row('Water the plants')).not.toHaveAttribute('inert', '')
    await expect(row('Water the plants')).toHaveCSS('opacity', '1')
    await expect(row('Water the plants').getByRole('button', { name: 'Remove Water the plants', exact: true })).toBeEnabled()
  })

  await test.step('a row swiped away leaves on from where the finger let it go, to that side', async () => {
    const title = row('Book the train').getByText('Book the train', { exact: true })
    const box = await requireBox(title)
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + 40, y)
    await page.mouse.down()
    for (let step = 1; step <= 10; step += 1) {
      await page.mouse.move(box.x + 40 - step * 12, y)
      await waitFrames(page, 1)
    }
    const watching = watch()
    await page.mouse.up()
    const { firstX, leftmost } = await watching
    expect(firstX!, 'it starts where the swipe let it go').toBeLessThan(-SWIPE_ROW_THRESHOLD_PX)
    expect(leftmost, 'and goes on to the same side').toBeLessThan(firstX! - 4)
    await expect(row('Book the train')).toHaveCount(0)
  })
  await assertNoErrors()
})

test('Rows of an ItemList with no keys of their own, shown together, come in together', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'lists-tree', { motion: 'premium' })
  const section = stage.getByTestId('moving-list-section')
  const list = section.getByRole('list', { name: 'Unkeyed list', exact: true })
  await section.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => performance.getEntriesByType('resource').some((entry) => /motion-impl/.test(entry.name)))
  await waitFrames(page, 3)
  const watching = list.evaluate(
    (ul) =>
      new Promise<number[][]>((done) => {
        const start = performance.now()
        const frames: number[][] = []
        const frame = () => {
          frames.push(([...ul.children] as HTMLElement[]).filter((li) => /Shown/.test(li.textContent ?? '')).map((li) => Number(getComputedStyle(li).opacity)))
          if (performance.now() - start < 600) requestAnimationFrame(frame)
          else done(frames)
        }
        requestAnimationFrame(frame)
      }),
  )
  await section.getByRole('button', { name: 'Show three', exact: true }).click()
  const frames = (await watching).filter((frame) => frame.length === 3)
  expect(frames.some((frame) => frame[0]! < 1), 'they fade in').toBe(true)
  for (const frame of frames) expect(Math.max(...frame) - Math.min(...frame), `one opacity per frame: ${frame.join(', ')}`).toBeLessThan(0.02)
  await assertNoErrors()
})

test('An ItemList drawn before Motion arrived keeps the focus of its row, and moves once the focus has left it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // The chunk is held until a row has the focus, as a route that focuses its current row at mount does.
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route(/motion-impl/, async (route) => {
    await held
    await route.continue()
  })
  const opening = openBench(page, 'lists-tree', { motion: 'premium' })
  const section = page.locator('[data-bench-stage]').getByTestId('moving-list-section')
  const list = section.getByRole('list', { name: 'Moving list', exact: true })
  const remove = list.getByRole('button', { name: 'Remove Call the bank', exact: true })
  await remove.focus()
  await remove.evaluate((button) => { button.dataset.probe = 'focused' })
  release()
  const { assertNoErrors } = await opening
  await page.waitForFunction(() => performance.getEntriesByType('resource').some((entry) => /motion-impl/.test(entry.name)))
  await page.waitForTimeout(400)
  await expect(remove, 'the focused button is still the same element, focused').toBeFocused()
  await expect(remove).toHaveAttribute('data-probe', 'focused')

  // The focus elsewhere, the list takes Motion at its next change: a removed row then leaves.
  await section.getByRole('button', { name: 'Add two', exact: true }).click()
  await expect(list.locator(':scope > li').filter({ hasText: 'Added 2' })).toHaveCSS('opacity', '1')
  await list.getByRole('button', { name: 'Remove Water the plants', exact: true }).click()
  await expect(list.locator(':scope > li[data-slot="item-exit"]')).toHaveCount(1)
  await expect(list.locator(':scope > li[data-slot="item-exit"]')).toHaveCount(0)
  await assertNoErrors()
})

test('With motion off a moving ItemList changes at once', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'lists-tree', { motion: 'off' })
  const section = stage.getByTestId('moving-list-section')
  const list = section.getByRole('list', { name: 'Moving list', exact: true })
  await section.getByRole('button', { name: 'Remove Call the bank', exact: true }).click()
  await expect(list.locator(':scope > li[data-slot="item-exit"]')).toHaveCount(0)
  await expect(list.locator(':scope > li').filter({ hasText: 'Call the bank' })).toHaveCount(0)
  await section.getByRole('button', { name: 'Add two', exact: true }).click()
  await expect(list.locator(':scope > li').filter({ hasText: 'Added 2' })).toHaveCSS('opacity', '1')
  await expect(list.locator(':scope > li[style]')).toHaveCount(0)
  await assertNoErrors()
})

test('Lists, SwipeRow, OverflowList, HubGrid, OnThisPage, SwipePager, Tree, VirtualList and ReorderList behavior, resizing and RTL', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'lists-tree')
  const telemetry = stage.getByTestId('lists-tree-telemetry')

  // dnd-kit attaches keyboard drag listeners via a zero-delay timer after Space activates a lift.
  const dragKeysReady = () => page.evaluate(() => new Promise<void>((resolve) => setTimeout(resolve)))

  const itemSection = stage.getByTestId('item-list-section')
  const itemGroup = itemSection.locator('[data-slot="item-group"]', { hasText: 'Active queue' })
  const groupToggle = itemGroup.getByRole('button', { name: /Active queue/ })
  const queueList = itemGroup.getByRole('list', { name: 'Active queue', exact: true })
  const invoiceRow = queueList.getByRole('button', { name: /Review Q4 invoice/ })
  const briefRow = queueList.getByRole('button', { name: /Prepare design brief/ })
  const briefAction = queueList.getByRole('button', { name: 'Inspect design brief', exact: true })
  const releaseRow = queueList.getByRole('button', { name: /Publish release notes/ })
  const releaseToggle = queueList.getByRole('button', { name: 'Mark release notes done', exact: true })
  const swipeRow = itemSection.locator('[data-slot="item-row-swipe"]')
  const swipeTitle = swipeRow.getByText('Send signed NDA to partner', { exact: true })

  const overflowSection = stage.getByTestId('overflow-list-section')
  const overflowItemsBox = overflowSection.locator('[data-slot="overflow-list-items"]')
  const overflowCue = overflowSection.locator('[data-slot="overflow-list-cue"]')

  const hubOtpSection = stage.getByTestId('hub-otp-section')
  const hubNav = hubOtpSection.getByRole('navigation', { name: 'Workspace services', exact: true })
  const hubTiles = hubNav.locator('[data-slot="hub-grid-item"]')
  const otpNav = hubOtpSection.getByRole('navigation', { name: 'On this page', exact: true })

  const pagerSection = stage.getByTestId('swipe-pager-section')
  const pagerRoot = pagerSection.locator('[data-slot="swipe-pager"]')
  const pagerScroll = pagerRoot.locator('[data-slot="swipe-pager-pages"]')
  const pagerPrev = pagerRoot.getByRole('button', { name: 'Previous page', exact: true })
  const pagerNext = pagerRoot.getByRole('button', { name: 'Next page', exact: true })
  const pagerDots = pagerSection.getByTestId('swipe-pager-dots')

  const treeSection = stage.getByTestId('tree-section')
  const tree = treeSection.getByRole('tree', { name: 'Project files', exact: true })
  const treeItem = (name: string) => tree.getByRole('treeitem', { name, exact: true })

  const virtualSection = stage.getByTestId('virtual-list-section')
  const virtualScroll = virtualSection.locator('[data-slot="virtual-list"]')
  const virtualList = virtualSection.getByRole('list', { name: 'Virtualized archive', exact: true })

  const reorderSection = stage.getByTestId('reorder-list-section')
  const reorderList = reorderSection.getByRole('list', { name: 'Priority order', exact: true })

  await test.step('ItemGroup, ItemList, ItemRow and SwipeRow handle selection, ledger/facts/figures, actions, keyboard nav and horizontal swipe', async () => {
    // Initial group state, ledger, ItemFigure, unread dot, and facts render cleanly.
    await expect(groupToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(itemGroup.locator('[data-slot="item-group-heading"] [data-slot="count"]')).toContainText('3')
    await expect(invoiceRow).toHaveAttribute('aria-current', 'true')

    // Under the quiet chrome a row that is not the current one answers a held press with a deeper fill than the
    // pointer's (the chrome's hover rule hid the row's own pressed step).
    await setBenchState(page, { theme: 'ashfall', scheme: 'light' })
    const rowFill = () => briefRow.evaluate((el) => getComputedStyle(el.closest('[data-slot="item-row"]')!).backgroundColor)
    const briefBox = (await briefRow.boundingBox())!
    await page.mouse.move(briefBox.x + 24, briefBox.y + briefBox.height / 2)
    await waitFrames(page, 2)
    const rowHover = await rowFill()
    await page.mouse.down()
    await expect.poll(rowFill).not.toBe(rowHover)
    await page.mouse.move(0, 0)
    await page.mouse.up()
    await setBenchState(page, { theme: 'base', scheme: 'light' })
    await expect(invoiceRow).toHaveAttribute('aria-current', 'true')
    await expect(invoiceRow.locator('[data-slot="item-row-ledger-start"]')).toHaveText('09:30')
    await expect(invoiceRow.locator('[data-slot="item-row-ledger-text"]')).toContainText('Finance')
    await expect(invoiceRow.locator('[data-slot="item-row-figure-value"]')).toHaveText('480')
    await expect(invoiceRow.locator('[data-slot="item-row-figure-total"]')).toHaveText('EUR')
    await expect(briefRow.locator('[data-slot="item-row-unread"]')).toBeVisible()
    await expect(briefRow.locator('[data-slot="item-row-fact"]')).toHaveCount(3)
    // The icon of a fact is centred on the line of its words.
    const offLine = await briefRow.locator('[data-slot="item-row-fact-mark"]').evaluate((mark) => {
      const icon = mark.firstElementChild!.getBoundingClientRect()
      const words = mark.nextElementSibling!.getBoundingClientRect()
      return Math.abs(icon.top + icon.height / 2 - (words.top + words.height / 2))
    })
    expect(offLine).toBeLessThanOrEqual(1)

    // The room over and under the words of a row is the density's, and 4px at `compact`: in a row that is a button, and
    // in one with an action or a control beside it.
    const room = (row: Locator) => row.evaluate((el) => {
      const box = el.closest('[data-slot="item-row"]')!.getBoundingClientRect()
      const words = el.querySelector('[data-slot="item-row-title"]')!.parentElement!.getBoundingClientRect()
      return [Math.round(words.top - box.top), Math.round(box.bottom - words.bottom)]
    })
    for (const [density, px] of [['compact', 4], ['large', 12], ['normal', 10]] as const) {
      await setDensity(page, density)
      for (const row of [invoiceRow, briefRow, releaseRow]) expect(await room(row), density).toEqual([px, px])
    }
    // A compact theme whose rows have less than that keeps its own (`margin`, 2px).
    await setBenchState(page, { theme: 'margin' })
    expect(await room(invoiceRow), 'margin').toEqual([2, 2])
    // Under a fact that is pressed there are at least 8px all the same: the area it is pressed on goes past its line.
    const underFact = await itemSection.getByRole('button', { name: 'Filter by Household', exact: true }).evaluate((el) =>
      el.closest('[data-slot="item-row"]')!.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom)
    expect(Math.round(underFact), 'margin').toBeGreaterThanOrEqual(8)
    await setBenchState(page, { theme: 'base' })

    // Only the main action carries an opening cue, including alongside a menu, checkbox or amount.
    const cue = '[data-slot="item-row-chevron"]'
    for (const row of [invoiceRow, briefRow, releaseRow]) {
      await expect(row.locator(cue)).toBeVisible()
      await expect(row.locator(cue)).toHaveAttribute('aria-hidden', 'true')
    }
    const history = itemSection.getByRole('list', { name: 'Queue history' })
    await expect(history.getByRole('link', { name: 'Previous entries', exact: true }).locator(cue)).toBeVisible()
    await expect(history.locator('[data-icon="chevron"]')).toHaveCSS('display', 'none')
    await expect(history.getByRole('button', { name: 'Pending sync' }).locator(cue)).toBeHidden()
    await expect(history.locator('[data-plain]').locator(cue)).toHaveCount(0)
    // A row with nothing to do when pressed is read, never a button that does nothing: no tab stop, no cue, still chosen.
    const next = history.locator('[data-slot="item-row"]', { hasText: 'Next sync' })
    await expect(next).toHaveAttribute('aria-current', 'true')
    await expect(next.locator(cue)).toHaveCount(0)
    await expect(history.getByRole('button', { name: /Next sync|Sync log/ })).toHaveCount(0)
    expect(await next.evaluate((el: HTMLElement) => [el.tagName, el.tabIndex])).toEqual(['DIV', -1])
    // A muted Text given as the meta of the chosen row takes the row's ink: the row dims it once, not twice.
    const metaText = history.getByTestId('current-meta-text')
    const inks = await metaText.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el.closest('[data-slot="item-row"]')!).color])
    expect(inks[0]).toBe(inks[1])
    const log = history.getByRole('button', { name: 'Open log', exact: true })
    const actions = history.locator('[data-slot="item-row-actions"]').filter({ hasText: 'Open log' })
    await page.mouse.move(0, 0)
    await expect(actions).toHaveCSS('opacity', '0')
    await history.getByText('Sync log', { exact: true }).hover()
    await expect(actions).toHaveCSS('opacity', '1')
    await log.focus()
    await page.mouse.move(0, 0)
    await expect(actions).toHaveCSS('opacity', '1')
    // A row whose press goes away once used (its action done) keeps the keys, read now, in either form of row.
    for (const title of ['Sync alert', 'Backup alert']) {
      const alert = history.getByRole('button', { name: new RegExp(`^${title}`) })
      await alert.focus()
      await page.keyboard.press('Enter')
      const read = history.locator('[data-slot="item-row"]', { hasText: title })
      await expect(read).toContainText('Seen')
      await expect(history.getByRole('button', { name: new RegExp(`^${title}`) })).toHaveCount(0)
      expect(await read.evaluate((el) => el === document.activeElement)).toBe(true)
      await expect(read).toHaveAttribute('data-plain', '')
      // Its press back while the keys are on it: the button takes them, not the page; then read again.
      await page.keyboard.press('u')
      await expect(read).toContainText('New')
      await expect(history.getByRole('button', { name: new RegExp(`^${title}`) })).toBeFocused()
      await expect(read).not.toHaveAttribute('tabindex')
      await page.keyboard.press('Enter')
      await expect(read).toContainText('Seen')
      expect(await read.evaluate((el) => el === document.activeElement)).toBe(true)
      // Nothing happens when a read row is pressed: no hover either.
      const ground = () => read.evaluate((el) => getComputedStyle(el).backgroundColor)
      await page.mouse.move(0, 0)
      const still = await ground()
      await read.hover()
      await waitFrames(page, 2)
      expect(await ground()).toBe(still)
      // Leaving it, the row gives up its stop: read rows are never in the Tab order.
      await page.keyboard.press('Tab')
      expect(await read.evaluate((el: HTMLElement) => [el === document.activeElement, el.hasAttribute('tabindex')])).toEqual([false, false])
    }
    // Under a quiet chrome too (Ashfall's): a row only read, plain or with its actions, takes no hover.
    await setBenchState(page, { theme: 'ashfall' })
    await expect(page.locator('html')).toHaveAttribute('data-chrome', 'quiet')
    for (const title of ['Last sync', 'Sync log']) {
      const read = history.locator('[data-slot="item-row"]', { hasText: title })
      const ground = () => read.evaluate((el) => getComputedStyle(el).backgroundColor)
      await page.mouse.move(0, 0)
      const still = await ground()
      await read.hover()
      await waitFrames(page, 2)
      expect(await ground()).toBe(still)
    }
    await setBenchState(page, { theme: 'base' })

    // Clicking a row selects it; row action & separate control toggle without hijacking selection.
    await briefRow.click()
    await expect(briefRow).toHaveAttribute('aria-current', 'true')
    await expect(invoiceRow).not.toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('row:brief')

    await briefAction.click()
    await expect(briefRow).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('row:brief rowAct:1')

    await expect(releaseToggle).toHaveAttribute('aria-pressed', 'false')
    await releaseToggle.click()
    await expect(releaseToggle).toHaveAttribute('aria-pressed', 'true')
    await expect(releaseRow.locator('[data-slot="item-row-title"]')).toHaveAttribute('data-done', '')
    await expect(briefRow).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('row:brief rowAct:1 done:true')

    // Keyboard navigation moves across rows and trailing actions cleanly.
    await invoiceRow.focus()
    await expect(invoiceRow).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(invoiceRow).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('row:invoice')

    await page.keyboard.press('Tab')
    await expect(briefRow).toBeFocused()
    await page.keyboard.press('Space')
    await expect(briefRow).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('row:brief')

    await page.keyboard.press('Tab')
    await expect(briefAction).toBeFocused()
    await expect(briefAction.locator('..')).toHaveCSS('opacity', '1')
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('rowAct:2')

    // Collapsible ItemGroup hides and restores its rows cleanly.
    const summary = groupToggle.locator('[data-slot="item-group-summary"]')
    await expect(summary).toHaveCount(0)
    await groupToggle.click()
    await expect(groupToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(itemGroup.locator('[data-slot="item-group-rows"]')).toBeHidden()
    await expect(summary).toHaveText('1 unread')
    await expect(telemetry).toContainText('groupOpen:false')

    await groupToggle.click()
    await expect(groupToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(queueList).toBeVisible()
    await expect(summary).toHaveCount(0)
    await expect(telemetry).toContainText('groupOpen:true')

    // SwipeRow: sub-threshold drag previews the rail without arming and bounces back without firing onAction.
    await swipeRow.scrollIntoViewIfNeeded()
    const titleBox = await requireBox(swipeTitle)
    const startLeftX = titleBox.x + 12
    const midY = titleBox.y + titleBox.height / 2

    await page.mouse.move(startLeftX, midY)
    await page.mouse.down()
    await page.mouse.move(startLeftX + (SWIPE_ROW_THRESHOLD_PX - 30), midY, { steps: 6 })
    const rail = swipeRow.locator('[data-slot="item-row-swipe-rail"]')
    await expect(rail).toHaveAttribute('data-side', 'start')
    await expect(rail).not.toHaveAttribute('data-armed', 'true')
    await page.mouse.up()
    await expect(rail).toHaveCount(0)
    await expect(telemetry).toContainText('swipe:none:0')

    // SwipeRow: dragging right past SWIPE_ROW_THRESHOLD_PX arms start rail and commits Complete on release.
    await page.mouse.move(startLeftX, midY)
    await page.mouse.down()
    await page.mouse.move(startLeftX + (SWIPE_ROW_THRESHOLD_PX + 40), midY, { steps: 10 })
    await expect(rail).toHaveAttribute('data-side', 'start')
    await expect(rail).toHaveAttribute('data-armed', 'true')
    await expect(rail).toContainText('Complete')
    await page.mouse.up()
    await expect(rail).toHaveCount(0)
    await expect(telemetry).toContainText('swipe:complete:1')

    // SwipeRow: dragging left past SWIPE_ROW_THRESHOLD_PX arms end rail and commits Archive on release.
    const startRightX = titleBox.x + Math.max(titleBox.width - 8, 150)
    await page.mouse.move(startRightX, midY)
    await page.mouse.down()
    await page.mouse.move(startRightX - (SWIPE_ROW_THRESHOLD_PX + 40), midY, { steps: 10 })
    await expect(rail).toHaveAttribute('data-side', 'end')
    await expect(rail).toHaveAttribute('data-armed', 'true')
    await expect(rail).toContainText('Archive')
    await page.mouse.up()
    await expect(rail).toHaveCount(0)
    await expect(telemetry).toContainText('swipe:archive:2')

    // SwipeRow: keyboard-accessible fallback button works without pointer gestures.
    const completeFallback = swipeRow.getByRole('button', { name: 'Complete', exact: true })
    await completeFallback.focus()
    await expect(completeFallback).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('swipe:complete-key:3')
  })

  await test.step('OverflowList renders inline at 720px, dynamically folds into +N Popover at 360px and 240px, and reveals folded items', async () => {
    await setStageWidth(page, 720)
    await expectNoHorizontalOverflow(stage)
    await expect(overflowItemsBox.locator('> [data-cut]')).toHaveCount(0)
    await expect(overflowCue).toHaveCount(0)

    // Narrow to 360px: excess badges become `data-cut` + `inert` and the `+N` Popover trigger appears.
    await setStageWidth(page, 360)
    await expectNoHorizontalOverflow(stage)
    const cutAt360 = await overflowItemsBox.locator('> [data-cut]').count()
    expect(cutAt360).toBeGreaterThan(0)
    const cueButton360 = overflowCue.getByRole('button', { name: `${cutAt360} more tags`, exact: true })
    await expect(cueButton360).toHaveText(`+${cutAt360}`)

    // Opening the overflow popover reveals the folded items, and Escape closes it restoring focus.
    await cueButton360.click()
    const popover360 = page.getByRole('dialog', { name: 'Folded tags', exact: true })
    await expect(popover360).toBeVisible()
    await expect(popover360.getByTestId('overflow-popover-items').locator('[data-slot="badge"]')).toHaveCount(cutAt360)
    await expect(popover360.getByText('Testing', { exact: true })).toBeVisible()
    await escapeLayer(page, popover360)
    await expect(popover360).toBeHidden()
    await expect(cueButton360).toBeFocused()

    // Narrow further to 240px: strictly more items fold into the overflow trigger, with zero overflow.
    await setStageWidth(page, 240)
    await expectNoHorizontalOverflow(stage)
    const cutAt240 = await overflowItemsBox.locator('> [data-cut]').count()
    expect(cutAt240).toBeGreaterThan(cutAt360)
    const cueButton240 = overflowCue.getByRole('button', { name: `${cutAt240} more tags`, exact: true })
    await expect(cueButton240).toHaveText(`+${cutAt240}`)

    await cueButton240.click()
    const popover240 = page.getByRole('dialog', { name: 'Folded tags', exact: true })
    await expect(popover240).toBeVisible()
    await expect(popover240.getByTestId('overflow-popover-items').locator('[data-slot="badge"]')).toHaveCount(cutAt240)
    await escapeLayer(page, popover240)
    await expect(popover240).toBeHidden()

    // Restoring full width unfolds all items inline again.
    await setStageWidth(page, null)
    await expect(overflowItemsBox.locator('> [data-cut]')).toHaveCount(0)
    await expect(overflowCue).toHaveCount(0)
  })

  await test.step('HubGrid adapts grid columns down to 240px and OnThisPage tracks aria-current and clicks', async () => {
    await expect(hubTiles).toHaveCount(7)

    // Clicking an enabled tile updates telemetry; disabled tile ignores forced clicks.
    await hubNav.getByRole('button', { name: 'Stats', exact: true }).click()
    await expect(telemetry).toContainText('hub:stats')
    const disabledTile = hubNav.getByRole('button', { name: 'Archive', exact: true })
    await expect(disabledTile).toBeDisabled()
    await disabledTile.click({ force: true })
    await expect(telemetry).toContainText('hub:stats')

    // Responsive column count shrinks progressively across 720 -> 360 -> 240 with zero overflow.
    await setStageWidth(page, 720)
    const colsAt720 = await countGridColumns(hubTiles)
    await expectNoHorizontalOverflow(stage)

    await setStageWidth(page, 360)
    const colsAt360 = await countGridColumns(hubTiles)
    await expectNoHorizontalOverflow(stage)

    await setStageWidth(page, 240)
    const colsAt240 = await countGridColumns(hubTiles)
    await expectNoHorizontalOverflow(stage)
    await setStageWidth(page, null)

    expect(colsAt720).toBeGreaterThan(colsAt360)
    expect(colsAt360).toBeGreaterThan(colsAt240)
    expect(colsAt240).toBeGreaterThanOrEqual(2)

    // OnThisPage: initial active link, level-3 indentation, click & keyboard callback + aria-current updates.
    const otpOverview = otpNav.getByRole('link', { name: 'Overview', exact: true })
    const otpHierarchy = otpNav.getByRole('link', { name: 'Hierarchy', exact: true })
    const otpShortcuts = otpNav.getByRole('link', { name: 'Keyboard shortcuts', exact: true })

    await expect(otpOverview).toHaveAttribute('aria-current', 'true')
    await expect(otpHierarchy).not.toHaveAttribute('aria-current', 'true')
    const [lvl2Pad, lvl3Pad] = await Promise.all([
      otpOverview.evaluate((el) => parseFloat(getComputedStyle(el).paddingInlineStart)),
      otpHierarchy.evaluate((el) => parseFloat(getComputedStyle(el).paddingInlineStart)),
    ])
    expect(lvl3Pad).toBeGreaterThan(lvl2Pad)

    await otpHierarchy.click()
    await expect(otpHierarchy).toHaveAttribute('aria-current', 'true')
    await expect(otpOverview).not.toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('otp:otp-hierarchy:1')
    await expect(hubOtpSection.getByTestId('on-this-page-active-note')).toHaveText('Current section: Hierarchy')

    await otpShortcuts.focus()
    await expect(otpShortcuts).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(otpShortcuts).toHaveAttribute('aria-current', 'true')
    await expect(otpHierarchy).not.toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('otp:otp-shortcuts:2')
  })

  await test.step('SwipePager navigates via prev/next buttons, direct page buttons, keyboard and scroll-swipe while syncing telemetry', async () => {
    const pages = pagerRoot.locator('[data-slot="swipe-pager-page"]')
    await expect(pages).toHaveCount(4)
    await expect(pages.nth(0)).toHaveAttribute('data-current', '')
    await expect(pagerPrev).toBeDisabled()
    await expect(pagerNext).toBeEnabled()
    await expect(telemetry).toContainText('pager:0')

    // Cancel a smooth turn before the first scroll frame. The next native scroll must still select page 2.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    await pagerScroll.focus()
    await pagerScroll.evaluate(async el => {
      for (const key of ['End', 'Home']) {
        el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
        await Promise.resolve()
      }
    })
    await waitFrames(page, 2)
    await expect(pages.nth(0)).toHaveAttribute('data-current', '')
    await pagerScroll.hover()
    await page.mouse.wheel(0, 200)
    await expect.poll(() => pagerScroll.evaluate(el => el.scrollTop / el.clientHeight)).toBe(1)
    await expect(pages.nth(1)).toHaveAttribute('data-current', '')
    await expect(pagerDots.getByRole('button', { name: 'Go to page 2' })).toHaveAttribute('aria-pressed', 'true')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await setBenchState(page, { motion: 'off' })
    await pagerScroll.press('Home')
    await expect(pages.nth(0)).toHaveAttribute('data-current', '')

    // Previous / Next buttons step through slides.
    await pagerNext.click()
    await expect(pages.nth(1)).toHaveAttribute('data-current', '')
    await expect(pagerPrev).toBeEnabled()
    await expect(telemetry).toContainText('pager:1')

    await pagerPrev.click()
    await expect(pages.nth(0)).toHaveAttribute('data-current', '')
    await expect(pagerPrev).toBeDisabled()
    await expect(telemetry).toContainText('pager:0')

    // Direct page-dot button jumps to page 3 and syncs scroll position.
    const dot3 = pagerDots.getByRole('button', { name: 'Go to page 3', exact: true })
    await dot3.click()
    await expect(dot3).toHaveAttribute('aria-pressed', 'true')
    await expect(pages.nth(2)).toHaveAttribute('data-current', '')
    await expect(telemetry).toContainText('pager:2')
    await expect.poll(() => pagerScroll.evaluate((el) => Math.round(el.scrollTop / el.clientHeight))).toBe(2)

    // Keyboard navigation on the scroll container: ArrowDown, Home, End, PageUp, ArrowUp.
    await pagerScroll.focus()
    await expect(pagerScroll).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(pages.nth(3)).toHaveAttribute('data-current', '')
    await expect(pagerNext).toBeDisabled()
    await expect(telemetry).toContainText('pager:3')

    await page.keyboard.press('Home')
    await expect(pages.nth(0)).toHaveAttribute('data-current', '')
    await expect(pagerPrev).toBeDisabled()
    await expect(telemetry).toContainText('pager:0')

    await page.keyboard.press('End')
    await expect(pages.nth(3)).toHaveAttribute('data-current', '')
    await expect(telemetry).toContainText('pager:3')

    await page.keyboard.press('PageUp')
    await expect(pages.nth(2)).toHaveAttribute('data-current', '')
    await expect(telemetry).toContainText('pager:2')

    await page.keyboard.press('ArrowUp')
    await expect(pages.nth(1)).toHaveAttribute('data-current', '')
    await expect(telemetry).toContainText('pager:1')
    await expect.poll(() => pagerScroll.evaluate((el) => Math.round(el.scrollTop / el.clientHeight))).toBe(1)
    await waitFrames(page, 2)

    // Scroll-swipe to slide 3 updates controlled index, data-current and telemetry.
    await pagerScroll.evaluate((el) => {
      el.scrollTop = 2 * el.clientHeight
    })
    await expect(pages.nth(2)).toHaveAttribute('data-current', '')
    await expect(dot3).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('pager:2')
  })

  await test.step('Tree handles nested click/keyboard expand & collapse, selection, disabled guard and narrow 240px indentation', async () => {
    await expect(tree).toBeVisible()
    await expect(treeItem('Workspace')).toHaveAttribute('aria-expanded', 'true')
    await expect(treeItem('Components')).toHaveAttribute('aria-expanded', 'false')
    await expect(treeItem('tokens.css')).toHaveAttribute('aria-selected', 'true')
    await expect(treeItem('tree.tsx')).toHaveCount(0)

    // Clicking a closed branch expands it and selects it.
    await treeItem('Components').click()
    await expect(treeItem('Components')).toHaveAttribute('aria-expanded', 'true')
    await expect(treeItem('tree.tsx')).toBeVisible()
    await expect(treeItem('item-list.tsx')).toBeVisible()
    await expect(telemetry).toContainText('tree:workspace/components')

    // Clicking a nested leaf updates selection and telemetry.
    await treeItem('tree.tsx').click()
    await expect(treeItem('tree.tsx')).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('tree:workspace/components/tree.tsx')

    // Disabled treeitem cannot be selected even with forced click.
    const disabledNode = treeItem('Archived specs')
    await expect(disabledNode).toHaveAttribute('aria-disabled', 'true')
    await disabledNode.click({ force: true })
    await expect(treeItem('tree.tsx')).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('tree:workspace/components/tree.tsx')

    // Keyboard navigation: ArrowDown, Space, ArrowUp, ArrowLeft (to parent & collapse), ArrowRight (expand & enter), Home, End, Enter.
    await treeItem('tree.tsx').focus()
    await expect(treeItem('tree.tsx')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(treeItem('item-list.tsx')).toBeFocused()
    await page.keyboard.press('Space')
    await expect(treeItem('item-list.tsx')).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('tree:workspace/components/item-list.tsx')

    await page.keyboard.press('ArrowUp')
    await expect(treeItem('tree.tsx')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(treeItem('Components')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(treeItem('Components')).toHaveAttribute('aria-expanded', 'false')
    await expect(treeItem('tree.tsx')).toHaveCount(0)

    await page.keyboard.press('ArrowRight')
    await expect(treeItem('Components')).toHaveAttribute('aria-expanded', 'true')
    await expect(treeItem('tree.tsx')).toBeVisible()
    await page.keyboard.press('ArrowRight')
    await expect(treeItem('tree.tsx')).toBeFocused()

    await page.keyboard.press('Home')
    await expect(treeItem('Workspace')).toBeFocused()
    await page.keyboard.press('End')
    await expect(treeItem('README.md')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(treeItem('README.md')).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('tree:readme.md treeOpen:readme.md')

    // Narrow 240px width preserves 3-level indentation cleanly without overflowing stage bounds.
    await setStageWidth(page, 240)
    await expectNoHorizontalOverflow(stage)
    const [pad1, pad2, pad3] = await Promise.all([
      treeItem('Workspace').evaluate((el) => parseFloat(getComputedStyle(el).paddingInlineStart)),
      treeItem('Components').evaluate((el) => parseFloat(getComputedStyle(el).paddingInlineStart)),
      treeItem('tree.tsx').evaluate((el) => parseFloat(getComputedStyle(el).paddingInlineStart)),
    ])
    expect(pad2).toBeGreaterThan(pad1)
    expect(pad3).toBeGreaterThan(pad2)
    const stageBox240 = await requireBox(stage)
    const deepRowBox = await requireBox(treeItem('tree.tsx'))
    expect(deepRowBox.x + deepRowBox.width).toBeLessThanOrEqual(stageBox240.x + stageBox240.width + 1.5)
    await setStageWidth(page, null)
  })

  await test.step('VirtualList mounts only a small windowed subset of 500 items and renders & selects scrolled rows', async () => {
    const rows = virtualList.getByRole('listitem')
    const initialMounted = await rows.count()
    expect(initialMounted).toBeGreaterThan(0)
    expect(initialMounted).toBeLessThan(40)
    await expect(rows.first()).toHaveAttribute('aria-setsize', '500')
    await expect(rows.first()).toHaveAttribute('aria-posinset', '1')
    await expect(virtualList.getByRole('button', { name: /Item 1\b/ })).toBeVisible()
    await expect(virtualList.getByRole('button', { name: /Item 250\b/ })).toHaveCount(0)
    await expect(virtualList.getByRole('button', { name: /Item 499\b/ })).toHaveCount(0)
    // The scrolled box is a named stop of its own, so the keys reach and scroll it when its rows are only read.
    await expect(virtualScroll).toHaveAttribute('role', 'region')
    await expect(virtualScroll).toHaveAttribute('tabindex', '0')
    await expect(virtualScroll).toHaveAccessibleName('Virtualized archive')

    // Scroll roughly halfway to Item 250: early items unmount, Item 250 mounts and handles click cleanly.
    await virtualScroll.evaluate((el) => {
      el.scrollTop = Math.round((248 / 500) * el.scrollHeight)
    })
    await waitFrames(page, 3)
    const item250 = virtualList.getByRole('button', { name: /Item 250\b/ })
    await expect(item250).toBeVisible()
    await expect(virtualList.getByRole('button', { name: /Item 1\b/ })).toHaveCount(0)
    expect(await rows.count()).toBeLessThan(40)
    await expect(item250.locator('..')).toHaveAttribute('aria-posinset', '250')
    await expect(item250.locator('..')).toHaveAttribute('aria-setsize', '500')

    await item250.click()
    await expect(item250).toHaveAttribute('aria-current', 'true')
    // A read row is chosen as a pressable one is: the same tint and the same bar at its start.
    const chosen = (el: Element) => {
      const bar = getComputedStyle(el, '::before')
      return [getComputedStyle(el).backgroundColor, bar.backgroundColor, bar.width, bar.height, bar.insetInlineStart]
    }
    await page.mouse.move(0, 0)
    const readChosen = itemSection.getByRole('list', { name: 'Queue history' }).locator('[data-slot="item-row"]', { hasText: 'Next sync' })
    expect(await readChosen.evaluate(chosen)).toEqual(await item250.evaluate(chosen))
    await expect(telemetry).toContainText('vRow:250')

    // Scroll to the bottom for Item 499 and click it.
    await virtualScroll.evaluate((el) => {
      el.scrollTop = el.scrollHeight
    })
    await waitFrames(page, 3)
    const item499 = virtualList.getByRole('button', { name: /Item 499\b/ })
    await expect(item499).toBeVisible()
    expect(await rows.count()).toBeLessThan(40)
    await item499.click()
    await expect(item499).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('vRow:499')
  })

  await test.step('ReorderList supports keyboard Space/Arrows/Escape cancel, Space drop and real pointer drag reorder', async () => {
    const handles = reorderList.locator('[data-slot="reorder-handle"]')
    const alphaHandle = reorderList.getByRole('button', { name: 'Move Alpha', exact: true })
    const gammaHandle = reorderList.getByRole('button', { name: 'Move Gamma', exact: true })

    await expect(handles).toHaveCount(4)
    // A handle that is only dragged says so under the pointer, as a Board card and a widget's grip do.
    await expect(handles.first()).toHaveCSS('cursor', 'grab')
    await expect(handles.first()).toHaveAccessibleName('Move Alpha')
    await expect(telemetry).toContainText('order:alpha,beta,gamma,delta')

    // Keyboard grab -> ArrowDown -> Escape cancels and preserves order & handle focus.
    await alphaHandle.focus()
    await alphaHandle.press('Space')
    await expect(alphaHandle).toHaveAttribute('aria-pressed', 'true')
    await expect(reorderList.locator('[data-slot="reorder-row"][data-dragging]')).toHaveCount(1)
    await dragKeysReady()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByText('Alpha at 2 of 4', { exact: true })).toBeAttached()
    await page.keyboard.press('Escape')
    await expect(alphaHandle).not.toHaveAttribute('aria-pressed', 'true')
    await expect(handles.first()).toHaveAccessibleName('Move Alpha')
    await expect(alphaHandle).toBeFocused()
    await expect(telemetry).toContainText('order:alpha,beta,gamma,delta')

    // Keyboard grab -> ArrowDown -> Space commits Alpha to index 1 (`beta,alpha,gamma,delta`).
    await alphaHandle.press('Space')
    await expect(alphaHandle).toHaveAttribute('aria-pressed', 'true')
    await dragKeysReady()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByText('Alpha at 2 of 4', { exact: true })).toBeAttached()
    await page.keyboard.press('Space')
    await expect(alphaHandle).not.toHaveAttribute('aria-pressed', 'true')
    await expect(handles.first()).toHaveAccessibleName('Move Beta')
    await expect(alphaHandle).toBeFocused()
    await expect(telemetry).toContainText('order:beta,alpha,gamma,delta move:0->1')

    // Keyboard upward move: grab Gamma (index 2) -> ArrowUp -> Space commits (`beta,gamma,alpha,delta`).
    await gammaHandle.focus()
    await gammaHandle.press('Space')
    await expect(gammaHandle).toHaveAttribute('aria-pressed', 'true')
    await dragKeysReady()
    await page.keyboard.press('ArrowUp')
    await expect(page.getByText('Gamma at 2 of 4', { exact: true })).toBeAttached()
    await page.keyboard.press('Space')
    await expect(gammaHandle).not.toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('order:beta,gamma,alpha,delta move:2->1')

    // Real pointer drag: drag Beta (index 0) down onto row 2 (Alpha center) -> `gamma,alpha,beta,delta`.
    const betaHandle = reorderList.getByRole('button', { name: 'Move Beta', exact: true })
    const row2 = reorderList.locator('[data-slot="reorder-row"]').nth(2)
    await betaHandle.scrollIntoViewIfNeeded()
    const betaBox = await requireBox(betaHandle)
    const row2Box = await requireBox(row2)
    const dragX = betaBox.x + betaBox.width / 2
    const startY = betaBox.y + betaBox.height / 2
    const targetY = row2Box.y + row2Box.height / 2

    await page.mouse.move(dragX, startY)
    await page.mouse.down()
    // Cross dnd-kit's 4px PointerSensor activationConstraint before sweeping to the target center.
    await page.mouse.move(dragX, startY + 8, { steps: 3 })
    await expect(reorderList.locator('[data-slot="reorder-row"][data-dragging]')).toHaveCount(1)
    await page.mouse.move(dragX, targetY, { steps: 12 })
    await waitFrames(page, 2)
    await page.mouse.up()

    await expect(reorderList.locator('[data-slot="reorder-row"][data-dragging]')).toHaveCount(0)
    await expect(handles.first()).toHaveAccessibleName('Move Gamma')
    await expect(telemetry).toContainText('order:gamma,alpha,beta,delta move:0->2')
  })

  await test.step('RTL mirrors SwipeRow, Tree arrows & indentation, and expectResponsiveSweep preserves state across [720, 360, 240]', async () => {
    await setBenchState(page, { dir: 'rtl' })
    await expect(invoiceRow.locator('[data-slot="item-row-chevron"]')).toHaveCSS('rotate', '180deg')
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)

    // In RTL, swiping left (negative X) activates the `start` action (Complete).
    await swipeRow.scrollIntoViewIfNeeded()
    const rtlTitleBox = await requireBox(swipeTitle)
    const rtlStartX = rtlTitleBox.x + rtlTitleBox.width - 12
    const rtlMidY = rtlTitleBox.y + rtlTitleBox.height / 2
    await page.mouse.move(rtlStartX, rtlMidY)
    await page.mouse.down()
    await page.mouse.move(rtlStartX - (SWIPE_ROW_THRESHOLD_PX + 40), rtlMidY, { steps: 10 })
    const rtlRail = swipeRow.locator('[data-slot="item-row-swipe-rail"]')
    await expect(rtlRail).toHaveAttribute('data-side', 'start')
    await expect(rtlRail).toHaveAttribute('data-armed', 'true')
    await page.mouse.up()
    await expect(telemetry).toContainText('swipe:complete:4')

    // In RTL, Tree uses ArrowRight to collapse and ArrowLeft to expand, with padding on the physical right.
    const componentsNode = treeItem('Components')
    await componentsNode.focus()
    await page.keyboard.press('ArrowRight')
    await expect(componentsNode).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('ArrowLeft')
    await expect(componentsNode).toHaveAttribute('aria-expanded', 'true')
    const rtlDeepPads = await treeItem('tree.tsx').evaluate((el) => {
      const style = getComputedStyle(el)
      return { left: parseFloat(style.paddingLeft), right: parseFloat(style.paddingRight) }
    })
    expect(rtlDeepPads.right).toBeGreaterThan(rtlDeepPads.left)

    // In RTL, OnThisPage level-3 link indents on the physical right.
    const rtlOtpPads = await otpNav.getByRole('link', { name: 'Hierarchy', exact: true }).evaluate((el) => {
      const style = getComputedStyle(el)
      return { left: parseFloat(style.paddingLeft), right: parseFloat(style.paddingRight) }
    })
    expect(rtlOtpPads.right).toBeGreaterThan(rtlOtpPads.left)

    await setBenchState(page, { dir: 'ltr' })
    await waitFrames(page, 2)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(briefRow).toHaveAttribute('aria-current', 'true')
        await expect(releaseToggle).toHaveAttribute('aria-pressed', 'true')
        await expect(otpNav.getByRole('link', { name: 'Keyboard shortcuts', exact: true })).toHaveAttribute('aria-current', 'true')
        await expect(pagerRoot.locator('[data-slot="swipe-pager-page"]').nth(2)).toHaveAttribute('data-current', '')
        await expect(treeItem('README.md')).toHaveAttribute('aria-selected', 'true')
        await expect(reorderList.locator('[data-slot="reorder-handle"]').first()).toHaveAccessibleName('Move Gamma')
        await expect(telemetry).toContainText('hub:stats')
        await expect(telemetry).toContainText('vRow:499')
        await expect(telemetry).toContainText('order:gamma,alpha,beta,delta')
      },
    })
  })

  assertNoErrors()
})

test.describe('Lists and tree on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch taps on ItemRow, Tree, SwipePager, HubGrid, OverflowList, OnThisPage and VirtualList pass 44px touch targets and mobile audit in light, dark and RTL', async ({ page, browserName }) => {
    const { stage, assertNoErrors } = await openBench(page, 'lists-tree')
    const telemetry = stage.getByTestId('lists-tree-telemetry')

    const itemSection = stage.getByTestId('item-list-section')
    const queueList = itemSection.getByRole('list', { name: 'Active queue', exact: true })
    const overflowSection = stage.getByTestId('overflow-list-section')
    const hubNav = stage.getByTestId('hub-otp-section').getByRole('navigation', { name: 'Workspace services', exact: true })
    const otpNav = stage.getByTestId('hub-otp-section').getByRole('navigation', { name: 'On this page', exact: true })
    const pagerSection = stage.getByTestId('swipe-pager-section')
    const pagerRoot = pagerSection.locator('[data-slot="swipe-pager"]')
    const pagerScroll = pagerRoot.locator('[data-slot="swipe-pager-pages"]')
    const tree = stage.getByTestId('tree-section').getByRole('tree', { name: 'Project files', exact: true })
    const virtualSection = stage.getByTestId('virtual-list-section')
    const virtualScroll = virtualSection.locator('[data-slot="virtual-list"]')
    const virtualList = virtualSection.getByRole('list', { name: 'Virtualized archive', exact: true })

    // Tap ItemRow and SwipeRow fallback button.
    const briefRow = queueList.getByRole('button', { name: /Prepare design brief/ })
    await expect(briefRow.locator('[data-slot="item-row-chevron"]')).toBeVisible()
    await briefRow.tap()
    await expect(briefRow).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('row:brief')

    await itemSection.locator('[data-slot="item-row-swipe"]').getByRole('button', { name: 'Complete', exact: true }).tap()
    await expect(telemetry).toContainText('swipe:complete-key:1')

    // The empty place of a missing icon grows with the icons under a finger: the titles stay in one column.
    const starts = await stage.getByRole('list', { name: 'On a card', exact: true }).locator('[data-slot="item-row-title"]').evaluateAll((titles) => titles.map((title) => title.getBoundingClientRect().left))
    expect(starts).toHaveLength(2)
    expect(Math.abs(starts[0]! - starts[1]!)).toBeLessThanOrEqual(0.5)

    await test.step('a swipe starting on row text completes the action once', async (step) => {
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      await touchSwipe(page, itemSection.getByText('Send signed NDA to partner', { exact: true }), 120, { inset: 40 })
      await expect(telemetry).toContainText('swipe:complete:2')
    })

    // Tap OverflowList `+N` trigger at 390px to reveal folded tags, then close cleanly.
    const cutCount = await overflowSection.locator('[data-slot="overflow-list-items"] > [data-cut]').count()
    expect(cutCount).toBeGreaterThan(0)
    const overflowTrigger = overflowSection.locator('[data-slot="overflow-list-cue"]').getByRole('button')
    await overflowTrigger.tap()
    const overflowPopover = page.getByRole('dialog', { name: 'Folded tags', exact: true })
    await expect(overflowPopover).toBeVisible()
    await escapeLayer(page, overflowPopover)
    await expect(overflowPopover).toBeHidden()

    // Tap HubGrid tile and OnThisPage section link.
    await hubNav.getByRole('button', { name: 'Files', exact: true }).tap()
    await expect(telemetry).toContainText('hub:files')

    const otpHierarchy = otpNav.getByRole('link', { name: 'Hierarchy', exact: true })
    await otpHierarchy.tap()
    await expect(otpHierarchy).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('otp:otp-hierarchy:1')

    // Tap SwipePager Next button and direct page button, then scroll-swipe back to slide 2.
    await pagerRoot.getByRole('button', { name: 'Next page', exact: true }).tap()
    await expect(telemetry).toContainText('pager:1')
    await pagerSection.getByTestId('swipe-pager-dots').getByRole('button', { name: 'Go to page 3', exact: true }).tap()
    await expect(telemetry).toContainText('pager:2')
    await expect.poll(() => pagerScroll.evaluate((el) => Math.round(el.scrollTop / el.clientHeight))).toBe(2)
    await waitFrames(page, 2)
    await pagerScroll.evaluate((el) => {
      el.scrollTop = el.clientHeight
    })
    await expect(telemetry).toContainText('pager:1')

    // Tap Tree branch to expand and tap nested leaf to select.
    const componentsBranch = tree.getByRole('treeitem', { name: 'Components', exact: true })
    await componentsBranch.tap()
    await expect(componentsBranch).toHaveAttribute('aria-expanded', 'true')
    const treeLeaf = tree.getByRole('treeitem', { name: 'tree.tsx', exact: true })
    await expect(treeLeaf).toBeVisible()
    await treeLeaf.tap()
    await expect(treeLeaf).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('tree:workspace/components/tree.tsx')

    // Scroll VirtualList on mobile and tap a scrolled row while keeping mounted DOM windowed.
    await virtualScroll.evaluate((el) => {
      el.scrollTop = Math.round((248 / 500) * el.scrollHeight)
    })
    await waitFrames(page, 3)
    expect(await virtualList.getByRole('listitem').count()).toBeLessThan(40)
    const mobileItem250 = virtualList.getByRole('button', { name: /Item 250\b/ })
    await expect(mobileItem250).toBeVisible()
    await mobileItem250.tap()
    await expect(mobileItem250).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('vRow:250')

    // Verify 44px touch targets, zero overflow and clean mobile audit in light, dark and RTL.
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectListLinkTouchHeights(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectListLinkTouchHeights(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})

// On the chosen row a part placed in `meta` (a `Badge`) keeps its own colours: only the meta's own text is quieter.
async function expectChosenMetaContrast(page: Page) {
  const { stage, assertNoErrors } = await openBench(page, 'lists-tree')
  const tree = stage.getByTestId('tree-section').getByRole('tree', { name: 'Project files', exact: true })
  const chosen = tree.getByRole('treeitem', { name: 'tokens.css', exact: true })
  await expect(chosen).toHaveAttribute('aria-selected', 'true')
  const meta = chosen.locator('[data-slot="tree-meta"]')
  await expect(meta.locator('[data-slot="badge"]')).toHaveCount(2)
  const rules = Object.fromEntries(Object.keys(RULES).filter((rule) => rule !== 'contrast').map((rule) => [rule, 'off']))
  for (const state of [{ scheme: 'light', dir: 'ltr' }, { scheme: 'dark', dir: 'ltr' }, { scheme: 'light', dir: 'rtl' }, { scheme: 'dark', dir: 'rtl' }] as const) {
    await setBenchState(page, state)
    await waitFrames(page, 2)
    await expectCleanAudit(page, { rules })
    // The meta's text is quieter than the name, and its badges are not faded with it.
    const look = await meta.evaluate((el) => ({
      opacity: getComputedStyle(el).opacity,
      badges: [...el.querySelectorAll('[data-slot="badge"]')].map((badge) => {
        let alpha = 1
        for (let node: Element | null = badge; node; node = node.parentElement) alpha *= Number(getComputedStyle(node).opacity)
        return alpha
      }),
    }))
    expect(look.opacity).toBe('1')
    expect(look.badges).toEqual([1, 1])
  }
  assertNoErrors()
}

test('A Badge in the meta of the chosen Tree row keeps its contrast at 1440px', async ({ page }) => {
  await expectChosenMetaContrast(page)
})

test.describe('Tree chosen row meta on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('A Badge in the meta of the chosen Tree row keeps its contrast at 390px', async ({ page }) => {
    await expectChosenMetaContrast(page)
  })
})
