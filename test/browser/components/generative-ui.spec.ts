// Per-component Playwright E2E suite for `@acaprino/sigrid/generative` (`GenerativeSurface`, `generativePlugin` inside
// `Chat`, `SIGRID_GENERATIVE`, `createGenerativeCharts`): progressive top-down streaming, R3/R4/ADHD structural
// normalization, form validation + `ConfirmDialog` gating, Italian localization, RTL physical mirroring, touch mobile
// hit areas, and `auditPage` visual compliance across viewports, container widths, and schemes.
import { expect, test } from 'playwright/test'
import {
  escapeLayer,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

test.describe('GenerativeSurface & generativePlugin desktop contract', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('streams top-down bindings, enforces R3/R4/ADHD guardrails, gates destructive intents, and passes responsive sweeps', async ({
    page,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'generative-ui')
    const telemetry = stage.getByTestId('generative-telemetry')
    const streamSection = stage.getByTestId('generative-stream-section')
    const guardSection = stage.getByTestId('generative-guardrails-section')
    const chatSection = stage.getByTestId('generative-chat-section')
    const invalidSection = stage.getByTestId('generative-invalid-section')

    await test.step('progressive top-down streaming resolves pending forward references into Metrics, BarChart, and Form', async () => {
      await stage.getByRole('button', { name: 'Stream start', exact: true }).click()
      await expect(telemetry).toContainText('step:0 streaming:true')
      const surface = streamSection.getByRole('region', { name: 'Payout panel', exact: true })
      await expect(surface).toHaveAttribute('data-state', 'streaming')
      await expect(streamSection).toContainText('€18,400')

      await stage.getByRole('button', { name: 'Stream next', exact: true }).click()
      await expect(telemetry).toContainText('step:1 streaming:true')
      await expect(streamSection).toContainText('Due Friday')
      await expect(streamSection.getByRole('button', { name: 'Approve payout' })).toBeDisabled()
      await expect(streamSection.getByRole('button', { name: 'Settlement times' })).toBeDisabled()
      await expect(telemetry).not.toContainText('event:payout.approve')

      await stage.getByRole('button', { name: 'Stream complete', exact: true }).click()
      await expect(telemetry).toContainText('step:2 streaming:false')
      await expect(surface).toHaveAttribute('data-state', 'ready')
      const details = streamSection.getByRole('button', { name: 'Settlement times' })
      const explanation = page.getByRole('dialog', { name: 'Settlement times' })
      await expect(explanation).toHaveCount(0)
      await details.press('Enter')
      await expect(explanation).toHaveAttribute('data-slot', 'popover-content')
      await expect(explanation).toContainText('All times are local.')
      await escapeLayer(page, explanation)
      await expect(details).toBeFocused()
      await expect(telemetry).toContainText('event:none')

      const chartSvg = streamSection.locator('figure[data-slot="chart"] svg.recharts-surface')
      await expect(chartSvg).toBeVisible()
      const chartBox = await chartSvg.boundingBox()
      expect(chartBox?.width ?? 0).toBeGreaterThan(80)
      expect(chartBox?.height ?? 0).toBeGreaterThan(80)
    })

    await test.step('Form validates required fields after submit gesture, updates choice cards & switch, and dispatches payload', async () => {
      await streamSection.getByRole('button', { name: 'Approve payout', exact: true }).click()
      await expect(streamSection.getByRole('alert')).toBeVisible()
      const refInput = streamSection.getByRole('textbox', { name: /Audit reference/ })
      await expect(refInput).toBeFocused()

      await refInput.fill('INV-2026-09')
      await expect(streamSection.getByRole('alert')).toHaveCount(0)

      await streamSection.getByRole('radio', { name: /End of day/ }).click()
      await streamSection.getByRole('switch', { name: 'Send partner receipt', exact: true }).locator('..').click()
      await streamSection.getByRole('button', { name: 'Approve payout', exact: true }).click()

      await expect(telemetry).toContainText('event:payout.approve:false:')
      await expect(telemetry).toContainText('"reference":"INV-2026-09"')
      await expect(telemetry).toContainText('"window":"eod"')
      await expect(telemetry).toContainText('"notify":false')
    })

    await test.step('destructive Button opens ConfirmDialog with Cancel focused, escapes cleanly, and confirms', async () => {
      await streamSection.getByRole('button', { name: 'Void batch', exact: true }).click()
      const dialog = page.getByRole('dialog', { name: 'Void payout batch?', exact: true })
      await expect(dialog).toBeVisible()
      await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused()

      await escapeLayer(page, dialog)
      await expect(dialog).toBeHidden()
      await expect(telemetry).not.toContainText('payout.void')

      await streamSection.getByRole('button', { name: 'Void batch', exact: true }).click()
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: 'Void batch', exact: true }).click()
      await expect(dialog).toBeHidden()
      await expect(telemetry).toContainText('event:payout.void:true:{}')
    })

    await test.step('R3, R4, and ADHD <= 5 choice guardrails normalize unconstrained model trees with zero audit conflicts', async () => {
      await expect(telemetry).toContainText('guards:r4-nested-surface,r4-nested-surface,adhd-choices-compacted,r3-extra-primary')
      // 6 choices were compacted into a Select combobox instead of 6 open ChoiceCards.
      await expect(guardSection.getByRole('combobox', { name: 'Region', exact: true })).toBeVisible()

      const conflicts = await page.evaluate(() => {
        const w = window as unknown as {
          __sigridSurfaces?: { conflicts: () => readonly unknown[] }
          __sigridPrimaryActions?: { conflicts: () => readonly unknown[] }
        }
        return {
          surfaces: w.__sigridSurfaces?.conflicts().length ?? 0,
          primaries: w.__sigridPrimaryActions?.conflicts().length ?? 0,
        }
      })
      expect(conflicts).toEqual({ surfaces: 0, primaries: 0 })
    })

    await test.step('Chat generativePlugin demotes inline primary actions (R3) and dispatches events; invalid block localizes in Italian', async () => {
      const promoteBtn = chatSection.getByRole('button', { name: 'Promote to stable', exact: true })
      await expect(promoteBtn).toBeVisible()
      await promoteBtn.click()
      await expect(telemetry).toContainText('event:release.promote:false:{}')

      await invalidSection.getByRole('button', { name: 'Show source', exact: true }).click()
      await expect(invalidSection).toContainText('=== not valid sigrid-ui ===')

      await stage.getByRole('button', { name: 'Toggle language', exact: true }).click()
      await expect(telemetry).toContainText('lang:it')
      await expect(invalidSection.getByRole('button', { name: 'Nascondi sorgente', exact: true })).toBeVisible()
      await stage.getByRole('button', { name: 'Toggle language', exact: true }).click()
      await expect(telemetry).toContainText('lang:en')
    })

    await test.step('stopped fences and nested forms are inert, host policy controls confirmation, rejection and retry', async () => {
      const toggle = stage.getByRole('button', { name: 'Toggle host scenario' })
      await toggle.click()
      await expect(invalidSection.locator('form')).toHaveCount(0)
      await expect(invalidSection.locator('[data-state="invalid"]')).toBeVisible()
      await expect(chatSection.locator('[data-slot="generative-surface"]')).toHaveCount(0)
      await expect(chatSection).toContainText('root = Button')

      const host = stage.getByTestId('host')
      const review = host.getByRole('button', { name: 'Review', exact: true })
      const note = host.getByRole('textbox', { name: 'Note' })
      const attempts = host.getByTestId('attempts')
      const group = host.getByRole('radiogroup', { name: 'Plan' })
      const dialog = page.getByRole('dialog', { name: 'Send payment?' })
      await expect(host.getByRole('button', { name: 'Unsupported' })).toBeDisabled()
      await review.click()
      await expect(group).toHaveAttribute('aria-required', 'true')
      await expect(group).toHaveAttribute('aria-invalid', 'true')
      await expect(group.getByRole('radio').first()).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(group.getByRole('radio').last()).toHaveAttribute('aria-checked', 'true')
      await review.click()
      await expect(host.getByRole('alert')).toBeVisible()
      await expect(dialog).toHaveCount(0)
      await expect(attempts).toHaveText('[]')

      await note.fill('approved')
      const replace = await host.getByRole('button', { name: 'Replace program' }).elementHandle()
      await review.click()
      await expect(dialog).toBeVisible()
      // Simulate new host data arriving while the underlying window is inert.
      await replace.evaluate(button => (button as HTMLButtonElement).click())
      await expect(dialog).toHaveCount(0)
      await expect(note).toHaveValue('')
      await expect(attempts).toHaveText('[]')

      await group.getByRole('radio').last().click()
      await note.fill('approved')
      await review.click()
      await dialog.getByRole('button', { name: 'Send', exact: true }).click()
      await expect(dialog.getByRole('button', { name: 'Send' })).toBeDisabled()
      // The simulated server can complete while the dialog is modal.
      await host.locator('button').filter({ hasText: 'Reject request' }).evaluate(button => (button as HTMLButtonElement).click())
      await expect(dialog).toHaveCount(0)
      await expect(host.getByRole('alert')).toBeVisible()
      await expect(note).toHaveValue('approved')
      await expect(review).toBeEnabled()
      await expect(attempts).toContainText('"confirmed":true')
      await expect(attempts).toContainText('"id":"b"')

      const suggestions = host.getByRole('button', { name: 'Open', exact: true })
      await suggestions.last().click()
      await expect(suggestions.first()).toBeDisabled()
      await expect(attempts).toContainText('"intent":"two"')
      await expect(attempts).toContainText('"value":"B"')
      await host.getByRole('button', { name: 'Reject request' }).click()
      await expect(host.getByRole('alert')).toBeVisible()
      await expect(suggestions.first()).toBeEnabled()
      await toggle.click()
    })

    await test.step('extended generative library renders Tabs, typed fields, R4-flattened ChangeSummary, charts, Diagram, MatchReview, ArtifactCard and chat diagramPlugin', async () => {
      const extendedSection = stage.getByTestId('generative-extended-section')
      await expect(extendedSection.locator('[data-slot="generative-surface"]')).toHaveAttribute('data-state', 'ready')

      // Tab 1: Form with multi-choice ChoiceField (>5 options folding behind Disclosure), NumberField(defaultValue=0, required=true),
      // SliderField, DateField, DateRangeField and Checklist.
      const multiGroup = extendedSection.locator('[data-slot="generative-choice-field"][data-multiple]')
      await expect(multiGroup.getByRole('checkbox', { name: 'Email', exact: true })).toBeChecked()
      await expect(multiGroup.getByRole('checkbox', { name: 'Weekly digest', exact: true })).toBeHidden()
      await multiGroup.getByRole('button', { name: 'More options (2)', exact: true }).click()
      const digest = multiGroup.getByRole('checkbox', { name: 'Weekly digest', exact: true })
      await expect(digest).toBeVisible()
      await digest.locator('..').click()
      await expect(digest).toBeChecked()

      await expect(extendedSection.getByRole('spinbutton', { name: /Extra seats/ })).toHaveValue('0')
      await expect(extendedSection.getByRole('slider', { name: 'Budget cap', exact: true })).toHaveAttribute(
        'aria-valuenow',
        '40',
      )
      await expect(extendedSection.locator('[data-slot="generative-slider-value"]')).toHaveText('40%')
      await expect(extendedSection.getByRole('button', { name: /Launch date/ })).toContainText('November 12, 2026')
      await expect(extendedSection.getByRole('button', { name: /Rollout window/ })).toContainText('November 14')

      const checklist = extendedSection.locator('[data-slot="action-checklist"]')
      await expect(checklist.getByRole('checkbox', { name: 'Freeze schema', exact: true })).toBeDisabled()
      const notify = checklist.getByRole('checkbox', { name: 'Email subscribers', exact: true })
      await notify.locator('..').click()
      await expect(notify).toBeChecked()

      // Submitting with NumberField at 0 passes required=true and emits all typed field payloads.
      await extendedSection.getByRole('button', { name: 'Save plan', exact: true }).click()
      await expect(extendedSection.getByRole('alert')).toHaveCount(0)
      await expect(telemetry).toContainText('event:plan.save:false:')
      await expect(telemetry).toContainText('"seats":0')
      await expect(telemetry).toContainText('"channels":["email","digest"]')
      await expect(telemetry).toContainText('"budget":40')
      await expect(telemetry).toContainText('"launch":"2026-11-12"')
      await expect(telemetry).toContainText('"start":"2026-11-14"')
      await expect(telemetry).toContainText('"end":"2026-11-18"')
      await expect(telemetry).toContainText('"steps":["prep","qa","notify"]')

      // Tab 2: ComparisonList (with null -> Not available), ChangeSummary flattened inside Card (R4), Progress,
      // ComboChart, Treemap, Heatmap, Diagram, MatchReview and ArtifactCard.
      await extendedSection.getByRole('tab', { name: 'Visuals & review', exact: true }).click()
      await expect(extendedSection.getByRole('table', { name: 'Hosting plans', exact: true })).toContainText(
        'Not available',
      )
      await expect(extendedSection.locator('[data-slot="change-summary"]')).toHaveAttribute('data-variant', 'plain')
      const surfaceConflicts = await page.evaluate(() => {
        const w = window as unknown as { __sigridSurfaces?: { conflicts: () => readonly unknown[] } }
        return w.__sigridSurfaces?.conflicts().length ?? 0
      })
      expect(surfaceConflicts).toBe(0)

      const progress = extendedSection.getByRole('progressbar', { name: 'Rollout progress', exact: true })
      await expect(progress).toHaveAttribute('aria-valuenow', '68')
      await expect(progress).toHaveAttribute('aria-valuetext', '68%')

      const comboSvg = extendedSection.locator('figure[data-slot="chart"] svg.recharts-surface')
      await expect(comboSvg).toBeVisible()
      await expect.poll(async () => (await comboSvg.boundingBox())?.width ?? 0).toBeGreaterThan(80)
      await expect.poll(async () => (await comboSvg.boundingBox())?.height ?? 0).toBeGreaterThan(80)

      await expect(extendedSection.locator('figure[data-slot="treemap"] [data-slot="treemap-tile"]')).toHaveCount(3)
      await expect(extendedSection.locator('figure[data-slot="heatmap"]')).toBeVisible()
      await expect(extendedSection.locator('figure[data-slot="heatmap"] [data-slot="heatmap-cell"]').first()).toBeVisible()

      const genDiagramSvg = extendedSection.locator('[data-slot="diagram"][data-type="c4-container"] svg[data-slot="diagram-notation"]')
      await expect(genDiagramSvg).toHaveAccessibleName('Order pipeline')
      await expect(genDiagramSvg.locator('[data-slot="diagram-node"]')).toHaveCount(3)

      const genMatch = extendedSection.locator('[data-slot="match-review"]')
      await expect(genMatch).toBeVisible()
      await genMatch.getByRole('button', { name: 'Confirm matches', exact: true }).click()
      await expect(telemetry).toContainText('event:matches.apply:false:')

      const genArtifact = extendedSection.locator('[data-slot="artifact-card"]')
      await expect(genArtifact).toContainText('Q4 rollout brief')
      await genArtifact.getByRole('button', { name: 'Open', exact: true }).click()
      await expect(telemetry).toContainText('event:artifact.open:false:')

      // Return to Tab 1 before responsive sweep.
      await extendedSection.getByRole('tab', { name: 'Plan & inputs', exact: true }).click()

      // Chat diagramPlugin: Zoom in and Show source inside generative-chat-section.
      const chatDiagram = chatSection.locator('[data-slot="diagram"][data-type="c4-context"]')
      await expect(chatDiagram).toBeVisible()
      const chatDiagramSvg = chatDiagram.locator('svg[data-slot="diagram-notation"]')
      const baseWidth = (await chatDiagramSvg.boundingBox())!.width
      await chatDiagram.getByRole('button', { name: 'Zoom in', exact: true }).click()
      await expect(chatDiagram.getByRole('button', { name: 'Reset zoom', exact: true })).toHaveText('125%')
      await expect.poll(async () => (await chatDiagramSvg.boundingBox())?.width ?? 0).toBeGreaterThan(baseWidth)
      await chatDiagram.getByRole('button', { name: 'Reset zoom', exact: true }).click()

      await chatDiagram.getByRole('button', { name: 'Show source', exact: true }).click()
      await expect(chatDiagram).toContainText('"c4-context"')
      await expect(chatDiagram).toContainText('Edge CDN')
      await chatDiagram.getByRole('button', { name: 'Hide source', exact: true }).click()
      await expect(chatDiagram).not.toContainText('"c4-context"')
    })

    await test.step('responsive viewport, container width, dark scheme, and physical RTL mirroring sweep', async () => {
      await stage.getByRole('heading', { level: 1 }).click()
      await waitFrames(page, 2)

      await expectResponsiveSweep(page, stage, {
        containerWidths: [720, 360],
        preserveState: async () => {
          await expect(streamSection).toContainText('€18,400')
          await expect(chatSection).toContainText('Release 0.53.0')
        },
      })

      // Verify physical RTL column reversal on the 2-column KPI grid.
      await setBenchState(page, { dir: 'rtl', scheme: 'light' })
      const rtlOrder = await streamSection.evaluate((el) => {
        const metrics = el.querySelectorAll<HTMLElement>('[data-slot="metric"]')
        if (metrics.length < 2) return null
        return {
          firstLeft: metrics[0]!.getBoundingClientRect().left,
          secondLeft: metrics[1]!.getBoundingClientRect().left,
        }
      })
      expect(rtlOrder).not.toBeNull()
      expect(rtlOrder!.firstLeft).toBeGreaterThan(rtlOrder!.secondLeft)
      await setBenchState(page, { dir: 'ltr', scheme: 'light' })
    })

    assertNoErrors()
  })
})

test.describe('GenerativeSurface & generativePlugin touch mobile contract', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('supports tap interactions, >= 44px touch targets, zero overflow, and clean mobile audit across schemes and RTL', async ({
    page,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'generative-ui')
    const telemetry = stage.getByTestId('generative-telemetry')
    const streamSection = stage.getByTestId('generative-stream-section')
    const chatSection = stage.getByTestId('generative-chat-section')

    await streamSection.getByRole('radio', { name: /End of day/ }).tap()
    const details = chatSection.getByRole('button', { name: 'Build details' })
    await details.tap()
    const sheet = page.getByRole('dialog', { name: 'Build details' })
    await expect(sheet).toHaveAttribute('data-slot', 'sheet-content')
    await expect(sheet.locator('[data-slot="sheet-handle"]')).toBeVisible()
    await expect(sheet).toContainText('Tests ran on two platforms.')
    await expectNoHorizontalOverflow(sheet)
    await sheet.getByRole('button', { name: 'Close', exact: true }).tap()
    await expect(sheet).toBeHidden()
    await expect(telemetry).toContainText('event:none')
    await chatSection.getByRole('button', { name: 'Promote to stable', exact: true }).tap()
    await expect(telemetry).toContainText('event:release.promote:false:{}')

    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(streamSection, 44)
    await expectTouchTargets(chatSection, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(streamSection, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
