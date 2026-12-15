// Per-component Playwright E2E suite for `Board` and `BoardCard`: lane geometry, concentric radii,
// hover-revealed card controls, keyboard reorder with focus restoration, quick-add footer, empty column state,
// RTL, light/dark schemes, and touch mobile navigation.
import { expect, test, type Locator } from 'playwright/test'
import {
  expectCleanAudit,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

/** Verifies neither the page nor the stage overflows horizontally (lanes scroll inside `[data-scroll-x]`). */
async function expectContainedBoard(stage: Locator): Promise<void> {
  const metrics = await stage.evaluate((node) => ({
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    stageOverflow: node.scrollWidth - node.clientWidth,
  }))
  expect(metrics.docOverflow).toBeLessThanOrEqual(1)
  expect(metrics.stageOverflow).toBeLessThanOrEqual(1)
}

test('Board lanes, concentric cards, hover-reveal actions, keyboard reorder and adaptivity work cleanly', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'board')
  const telemetry = stage.getByTestId('board-telemetry')
  const board = stage.locator('[data-slot="board"]')
  await expect(board).toBeVisible()

  await test.step('lanes align to a uniform baseline, cards use concentric radii, and empty columns display 0 cleanly', async () => {
    const lanes = board.locator('[data-slot="board-column"]')
    await expect(lanes).toHaveCount(3)

    // Uniform stretched column heights across populated and empty lanes.
    const heights = await lanes.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)))
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1)

    // Empty column shows `0` count and calm borderless empty text at rest.
    const doneLane = board.locator('[data-slot="board-column"][data-column-id="done"]')
    await expect(doneLane.locator('[data-slot="count"]')).toHaveText('0')
    await expect(doneLane.locator('[data-slot="board-empty"]')).toBeVisible()
    await expect(doneLane.locator('[data-slot="board-empty"]')).toHaveCSS('border-top-style', 'solid')
    await expect(doneLane.locator('[data-slot="board-empty"]')).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')

    // Concentric radii: outer lane radius > inner card radius.
    const radii = await board.evaluate((root) => {
      const lane = root.querySelector('[data-slot="board-column"]')!
      const item = root.querySelector('[data-slot="board-item"]')!
      return {
        lane: parseFloat(getComputedStyle(lane).borderTopLeftRadius),
        item: parseFloat(getComputedStyle(item).borderTopLeftRadius),
      }
    })
    expect(radii.lane).toBeGreaterThan(radii.item)

    // Legacy `facts` card renders a middot separator between plain facts.
    const factsCard = board.locator('[data-slot="board-item"][data-item-key="t-2"]')
    await expect(factsCard.locator('[data-slot="board-card-facts"]')).toContainText('A11y')
    await expect(factsCard.locator('[data-slot="board-card-facts"]')).toContainText('·')
    await expect(factsCard.locator('[data-slot="board-card-facts"]')).toContainText('Leo')
  })

  await test.step('fine-pointer card actions stay quiet at rest and reveal cleanly on hover, focus and open menu', async () => {
    const firstCard = board.locator('[data-slot="board-item"][data-item-key="t-1"]')
    const actions = firstCard.locator('[data-slot="board-card-actions"]')
    await expect(actions).toHaveCSS('opacity', '0')

    await firstCard.hover()
    await expect(actions).toHaveCSS('opacity', '1')

    // Move away, then focus the move button via keyboard: actions stay visible while focused.
    await page.mouse.move(0, 0)
    await expect(actions).toHaveCSS('opacity', '0')
    const moveBtn = firstCard.getByRole('button', { name: 'Move Finalize onboarding copy' })
    await moveBtn.focus()
    await expect(actions).toHaveCSS('opacity', '1')

    // Clicking the card title opens the card; clicking its checkbox does not trigger card open.
    await firstCard.getByRole('button', { name: 'Finalize onboarding copy', exact: true }).click()
    await expect(telemetry).toContainText('opened:t-1')

    const checkCard = board.locator('[data-slot="board-item"][data-item-key="t-3"]')
    const checkbox = checkCard.getByRole('checkbox', { name: 'Complete Confirm checklist items' })
    await checkbox.locator('..').click()
    await expect(checkbox).toBeChecked()
    await expect(telemetry).toContainText('opened:t-1')
  })

  await test.step('keyboard move menu moves a card to another lane, updates counts and restores focus', async () => {
    const firstCard = board.locator('[data-slot="board-item"][data-item-key="t-1"]')
    const moveBtn = firstCard.getByRole('button', { name: 'Move Finalize onboarding copy' })
    await moveBtn.focus()
    await moveBtn.press('Enter')

    const doneOption = page.getByRole('menuitem', { name: 'Done' })
    await expect(doneOption).toBeVisible()
    await doneOption.click()

    const doneLane = board.locator('[data-slot="board-column"][data-column-id="done"]')
    await expect(doneLane.locator('[data-slot="count"]')).toHaveText('1')
    await expect(doneLane.locator('[data-slot="board-item"][data-item-key="t-1"]')).toBeVisible()
    await expect(doneLane.getByRole('button', { name: 'Move Finalize onboarding copy' })).toBeFocused()
    await expect(doneLane.locator('[data-slot="board-card-title"]')).toHaveAttribute('data-done', '')
  })

  await test.step('column footer quick-add appends a card right under the existing list', async () => {
    const progressLane = board.locator('[data-slot="board-column"][data-column-id="progress"]')
    await progressLane.getByRole('button', { name: 'Add card to In progress' }).click()
    await expect(progressLane.locator('[data-slot="count"]')).toHaveText('2')
    await expect(progressLane.getByText('Quick card 1')).toBeVisible()
    await expect(telemetry).toContainText('added:1')
  })

  await test.step('responsive sweep across desktop/tablet/compact widths, light/dark and RTL passes audit cleanly', async () => {
    await expectContainedBoard(stage)
    await expectCleanAudit(page)

    for (const width of [960, 560, 340]) {
      await setStageWidth(page, width)
      await waitFrames(page, 2)
      await expectContainedBoard(stage)
      await expectCleanAudit(page)
    }
    await setStageWidth(page, null)

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await waitFrames(page, 2)
    await expect(telemetry).toContainText('added:1')
    await expect(board.locator('[data-slot="board-column"][data-column-id="done"] [data-slot="count"]')).toHaveText('1')
  })

  assertNoErrors()
})

test.describe('Board on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('mobile chip strip switches lanes, card actions stay visible at 44px and audit passes in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'board')
    const board = stage.locator('[data-slot="board"]')
    await expect(board).toBeVisible()

    // Narrow touch shows column chips and keeps move buttons visible & >= 44px touch-sized.
    const chips = board.locator('[data-slot="board-chips"]')
    await expect(chips).toBeVisible()
    const firstActions = board.locator('[data-slot="board-item"][data-item-key="t-1"] [data-slot="board-card-actions"]')
    await expect(firstActions).toHaveCSS('opacity', '1')
    const moveBtn = board.getByRole('button', { name: 'Move Finalize onboarding copy' })
    const btnBox = await moveBtn.boundingBox()
    expect(btnBox).not.toBeNull()
    expect(btnBox!.width).toBeGreaterThanOrEqual(43.5)
    expect(btnBox!.height).toBeGreaterThanOrEqual(43.5)

    // Tapping a chip switches to that column.
    await chips.getByRole('button', { name: 'In progress' }).tap()
    await expect(chips.getByRole('button', { name: 'In progress' })).toHaveAttribute('aria-pressed', 'true')

    await expectContainedBoard(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectContainedBoard(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
