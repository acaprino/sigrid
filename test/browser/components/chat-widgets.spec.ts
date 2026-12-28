// Per-component Playwright E2E suite for AI chat companion widgets (`MatchReview`, `ActionChecklist`, `ArtifactCard`,
// `ActionReceipt`): SearchableSelect filtering above 12 targets, confidence-to-Corrected swap, review filter toggles,
// recoverable row errors, locked checklist steps, inline addition, non-animated drafting vs ready artifacts, R3 zero
// solid primaries, expandable receipt facts, Undo state transition, responsive sweep, audit and dark RTL mobile touch.
import { expect, test } from 'playwright/test'
import {
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
} from '../helpers/component-contract'

test.describe('Chat widgets desktop contract', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('MatchReview, ActionChecklist, ArtifactCard and ActionReceipt uphold behavior, R3/R4, responsive sweep and audit', async ({
    page,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'chat-widgets')
    const telemetry = stage.getByTestId('bench-telemetry')
    const matchSection = stage.getByTestId('bench-match-review')
    const checklistSection = stage.getByTestId('bench-action-checklist')
    const artifactSection = stage.getByTestId('bench-artifact-card')
    const receiptSection = stage.getByTestId('bench-action-receipt')

    await test.step('MatchReview uses SearchableSelect above 12 targets, swaps confidence to Corrected, filters rows and preserves edits on refusal', async () => {
      await expect(matchSection.locator('[data-slot="searchable-select-trigger"]')).toHaveCount(2)
      const row1 = matchSection.locator('[data-slot="match-review-row"][data-item-id="m-1"]')
      const row2 = matchSection.locator('[data-slot="match-review-row"][data-item-id="m-2"]')
      const picker1 = row1.getByRole('button', { name: 'AWS Europe', exact: true })
      const picker2 = row2.getByRole('button', { name: 'Northwind Freight', exact: true })
      const popup = page.locator('[data-slot="searchable-select-content"]')
      const search = popup.getByRole('combobox', { name: 'Search options', exact: true })

      await expect(row1.getByText('Confidence · 94%')).toBeVisible()
      await expect(row1.getByText('Corrected')).toBeHidden()

      // Filter 14 targets via SearchableSelect and reassign row 1.
      await picker1.click()
      await expect(popup).toBeVisible()
      await search.fill('SaaS')
      await expect(popup.getByRole('option')).toHaveCount(1)
      await popup.getByRole('option', { name: /SaaS subscriptions/ }).click()
      await expect(popup).toBeHidden()
      await expect(picker1).toContainText('SaaS subscriptions')
      await expect(row1).toHaveAttribute('data-corrected', '')
      await expect(row1.getByText('Corrected')).toBeVisible()
      await expect(row1.getByText('Confidence · 94%')).toBeHidden()

      // Confirm row 1 and verify filter toggle hides confirmed rows under Needs review.
      const confirm1 = row1.getByRole('checkbox', { name: /Confirm AWS Europe/ })
      await confirm1.locator('..').click()
      await expect(confirm1).toBeChecked()
      await expect(matchSection.locator('[data-slot="match-review-progress"]')).toHaveText('1 of 2 confirmed')

      await matchSection.getByRole('button', { name: 'Needs review', exact: true }).click()
      await expect(row1).toHaveCount(0)
      await expect(row2).toBeVisible()
      await matchSection.getByRole('button', { name: 'Confirmed', exact: true }).click()
      await expect(row1).toBeVisible()
      await expect(row2).toHaveCount(0)
      await matchSection.getByRole('button', { name: 'All', exact: true }).click()
      await expect(row1).toBeVisible()
      await expect(row2).toBeVisible()

      // Confirm while row 2 still points to archived account: shows banner + row error and preserves row 1 edits.
      await matchSection.getByRole('button', { name: 'Confirm matches', exact: true }).click()
      await expect(matchSection.getByText('Check category')).toBeVisible()
      await expect(row2.getByRole('alert')).toHaveText('Archived account')
      await expect(picker2).toHaveAttribute('aria-invalid', 'true')
      await expect(telemetry).toContainText('match:refused')
      await expect(picker1).toContainText('SaaS subscriptions')
      await expect(confirm1).toBeChecked()

      // Fix row 2 via SearchableSelect filter and confirm cleanly.
      await picker2.click()
      await expect(popup).toBeVisible()
      await search.fill('Courier')
      await expect(popup.getByRole('option')).toHaveCount(1)
      await popup.getByRole('option', { name: /Courier & shipping/ }).click()
      await expect(popup).toBeHidden()
      await expect(row2.getByRole('alert')).toHaveCount(0)
      await expect(picker2).not.toHaveAttribute('aria-invalid', 'true')
      await expect(row2.getByText('Corrected')).toBeVisible()

      await matchSection.getByRole('button', { name: 'Confirm matches', exact: true }).click()
      await expect(matchSection.getByText('Check category')).toHaveCount(0)
      await expect(telemetry).toContainText('match:saved:saas,shipping')
    })

    await test.step('ActionChecklist toggles items, preserves locked item with reason, adds custom item and logs confirmation', async () => {
      const count = checklistSection.locator('[data-slot="action-checklist-count"]')
      await expect(count).toHaveText('2 of 3 selected')

      const locked = checklistSection.getByRole('checkbox', { name: 'Run database backup', exact: true })
      await expect(locked).toBeDisabled()
      await expect(locked).toBeChecked()
      await expect(checklistSection.locator('[data-slot="action-checklist-locked-reason"]')).toHaveText(
        'Required by backup policy',
      )

      const item2 = checklistSection.getByRole('checkbox', { name: 'Notify status page', exact: true })
      const item3 = checklistSection.getByRole('checkbox', { name: 'Purge CDN cache', exact: true })
      await expect(item2).toBeChecked()
      await expect(item3).not.toBeChecked()

      await item2.locator('..').click()
      await expect(item2).not.toBeChecked()
      await item3.locator('..').click()
      await expect(item3).toBeChecked()
      await expect(count).toHaveText('2 of 3 selected')

      const addInput = checklistSection.getByRole('textbox', { name: 'Add item', exact: true })
      await addInput.fill('Verify smoke suite')
      await checklistSection.getByRole('button', { name: 'Add item', exact: true }).click()
      await expect(addInput).toHaveValue('')
      await expect(checklistSection.getByRole('checkbox', { name: 'Verify smoke suite', exact: true })).toBeChecked()
      await expect(count).toHaveText('3 of 4 selected')

      await checklistSection.getByRole('button', { name: 'Continue', exact: true }).click()
      await expect(telemetry).toContainText('checklist:s-1,s-3,added-1')
      await expect(telemetry).toContainText('added:Verify smoke suite')
    })

    await test.step('ArtifactCard disables Download while drafting with zero looping animations, fires ready actions and uses zero solid primaries across all 4 widgets', async () => {
      const draftingCard = artifactSection.locator('[data-slot="artifact-card"][data-status="drafting"]')
      const readyCard = artifactSection.locator('[data-slot="artifact-card"][data-status="ready"]')

      await expect(draftingCard).toContainText('Drafting')
      await expect(draftingCard.getByRole('button', { name: 'Download', exact: true })).toBeDisabled()
      await expect(draftingCard.getByRole('button', { name: 'Open', exact: true })).toBeEnabled()

      const hasLoopingAnimation = await draftingCard.evaluate((node) => {
        const loops = (el: Element) => {
          const style = getComputedStyle(el)
          if (style.animationName !== 'none' && style.animationIterationCount === 'infinite') return true
          return el.getAnimations().some((anim) => anim.effect?.getTiming().iterations === Infinity)
        }
        return [node, ...node.querySelectorAll('*')].some(loops)
      })
      expect(hasLoopingAnimation).toBe(false)

      await expect(readyCard).toContainText('Ready')
      await readyCard.getByRole('button', { name: 'Open', exact: true }).click()
      await expect(telemetry).toContainText('artifact:open:ready')
      const downloadBtn = readyCard.getByRole('button', { name: 'Download', exact: true })
      await expect(downloadBtn).toBeEnabled()
      await downloadBtn.click()
      await expect(telemetry).toContainText('artifact:download:ready')
      await expect(readyCard.getByRole('button', { name: 'Copy', exact: true })).toBeVisible()

      for (const section of [matchSection, checklistSection, artifactSection, receiptSection]) {
        await expect(section.locator('[data-slot="button"][data-variant="default"]')).toHaveCount(0)
      }
    })

    await test.step('ActionReceipt reveals facts via Details disclosure and Undo transitions status to Undone removing Undo button', async () => {
      const receipt = receiptSection.locator('[data-slot="action-receipt"]')
      await expect(receipt).toHaveAttribute('data-status', 'done')
      await expect(receipt.locator('[data-slot="action-receipt-status"]')).toHaveText('Done')

      await receipt.getByRole('button', { name: 'Open', exact: true }).click()
      await expect(telemetry).toContainText('receiptOpen:1')

      const details = receipt.locator('[data-slot="disclosure-row"]')
      await expect(details).toHaveAttribute('aria-expanded', 'false')
      await expect(details).toContainText('Details')
      await expect(receipt.getByText('Q4 Archive', { exact: true })).toBeHidden()

      await details.click()
      await expect(details).toHaveAttribute('aria-expanded', 'true')
      await expect(receipt.getByText('Q4 Archive', { exact: true })).toBeVisible()
      await expect(receipt.getByText('14 invoices', { exact: true })).toBeVisible()

      await receipt.getByRole('button', { name: 'Undo', exact: true }).click()
      await expect(receipt).toHaveAttribute('data-status', 'undone')
      await expect(receipt.locator('[data-slot="action-receipt-status"]')).toHaveText('Undone')
      await expect(receipt.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0)
      await expect(telemetry).toContainText('receipt:undone')
    })

    await test.step('responsive sweep and visual audit pass cleanly', async () => {
      await expectResponsiveSweep(page, stage, {
        containerWidths: [720, 360],
        preserveState: async () => {
          await expect(telemetry).toContainText('receipt:undone')
        },
      })
    })

    assertNoErrors()
  })
})

test.describe('Chat widgets on touch mobile in dark RTL', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('verifies 44px touch targets, zero horizontal overflow and zero errors', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'chat-widgets', {
      scheme: 'dark',
      dir: 'rtl',
    })

    await expectTouchTargets(stage)
    await expectNoHorizontalOverflow(stage)

    const receipt = stage.getByTestId('bench-action-receipt').locator('[data-slot="action-receipt"]')
    await receipt.locator('[data-slot="disclosure-row"]').tap()
    await expect(receipt.getByText('Q4 Archive', { exact: true })).toBeVisible()
    await expectNoHorizontalOverflow(stage)

    assertNoErrors()
  })
})
