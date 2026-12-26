// Per-component Playwright E2E suite for `Swatches` (full 18-colour palette in scrollable `ScrollArea`,
// compact subset with non-palette hex fallback, pointer click on visible swatch control, keyboard navigation
// and focus outline clearance at Home/End, container width wrapping, and mobile coarse-pointer touch targets).
import { expect, test, type Locator } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectSamplesKeepColor,
  expectThreeLooks,
  openBench,
  pointerLooks,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

const PALETTE_NAMES = [
  'Red',
  'Coral',
  'Orange',
  'Brown',
  'Amber',
  'Lime',
  'Green',
  'Emerald',
  'Teal',
  'Turquoise',
  'Blue',
  'Slate',
  'Indigo',
  'Violet',
  'Orchid',
  'Magenta',
  'Pink',
  'Burgundy',
] as const

const COMPACT_NAMES = ['Red', 'Amber', 'Emerald', 'Blue', 'Color 5'] as const
const HEX_PATTERN = /#[0-9a-f]{3,8}/i

/** Resolves Ark's hidden radio `<input>`, wrapping `<label>` item, and visible swatch `[data-slot="radio-group-item"]`. */
function swatchParts(group: Locator, name: string) {
  const input = group.getByRole('radio', { name, exact: true })
  const item = input.locator('..')
  const control = item.locator('[data-slot="radio-group-item"]')
  return { input, item, control }
}

/**
 * Verifies the checked swatch draws a solid focus outline (`outlineWidth + outlineOffset`)
 * whose full extent fits inside both its scroll viewport and its own radiogroup box.
 */
async function expectCheckedFocusOutlineFits(viewport: Locator): Promise<void> {
  await expect
    .poll(() =>
      viewport.evaluate((container) => {
        const swatch = container.querySelector<HTMLElement>('[data-slot="radio-group-item"][data-state="checked"]')
        if (!swatch) return { ok: false, reason: 'missing checked swatch' }
        const group = swatch.closest<HTMLElement>('[data-slot="radio-group"]')
        if (!group) return { ok: false, reason: 'missing radio-group' }
        const style = getComputedStyle(swatch)
        if (style.outlineStyle !== 'solid') return { ok: false, reason: `outlineStyle=${style.outlineStyle}` }
        const outlineWidth = parseFloat(style.outlineWidth) || 0
        const outlineOffset = parseFloat(style.outlineOffset) || 0
        const extent = outlineWidth + outlineOffset
        if (outlineWidth <= 0 || outlineOffset <= 0) {
          return { ok: false, reason: `outlineWidth=${outlineWidth}, outlineOffset=${outlineOffset}` }
        }
        const item = swatch.getBoundingClientRect()
        const fitsInside = (bounds: DOMRect) =>
          item.left - extent >= bounds.left - 0.5 &&
          item.right + extent <= bounds.right + 0.5 &&
          item.top - extent >= bounds.top - 0.5 &&
          item.bottom + extent <= bounds.bottom + 0.5
        const inViewport = fitsInside(container.getBoundingClientRect())
        const inGroup = fitsInside(group.getBoundingClientRect())
        return {
          ok: inViewport && inGroup,
          reason: inViewport ? (inGroup ? 'ok' : 'clipped by group') : 'clipped by viewport',
        }
      }),
    )
    .toEqual({ ok: true, reason: 'ok' })
}

/** Counts distinct visual wrap rows formed by `[data-slot="radio-group-item"]` controls inside a swatch group. */
async function countSwatchRows(group: Locator): Promise<number> {
  return group.evaluate((node) => {
    const tops: number[] = []
    for (const el of node.querySelectorAll<HTMLElement>('[data-slot="radio-group-item"]')) {
      const top = el.getBoundingClientRect().top
      if (!tops.some((seen) => Math.abs(seen - top) < 4)) tops.push(top)
    }
    return tops.length
  })
}

/**
 * Verifies 44px coarse-pointer touch targets across every visible `[data-slot="radio-group-item"][data-variant="swatch"]`
 * (Ark hides `<input type="radio">` visually while `pointer-coarse:size-11` sizes the swatch itself to 44px) and
 * enabled buttons (`::after` `.touch-area`).
 */
async function expectSwatchTouchTargets(container: Locator, expectedSwatches: number, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    const swatches = node.querySelectorAll<HTMLElement>('[data-slot="radio-group-item"][data-variant="swatch"]')
    for (const el of swatches) {
      const rect = el.getBoundingClientRect()
      if (rect.width < min - 0.5 || rect.height < min - 0.5) {
        const label = el.parentElement?.querySelector('input')?.getAttribute('aria-label') ?? el.getAttribute('data-color') ?? 'swatch'
        issues.push(`${label} (${Math.round(rect.width)}x${Math.round(rect.height)})`)
      }
    }
    const buttons = node.querySelectorAll<HTMLElement>('button:not(:disabled)')
    for (const btn of buttons) {
      const style = getComputedStyle(btn)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = btn.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      const after = getComputedStyle(btn, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        issues.push(`${btn.getAttribute('aria-label') ?? btn.textContent?.trim() ?? 'button'} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { swatchCount: swatches.length, issues }
  }, minPx)
  expect(report.swatchCount).toBe(expectedSwatches)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('Swatches pointer click, keyboard navigation, focus outline clearance, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'swatches')
  const telemetry = stage.getByTestId('swatches-telemetry')
  const preview = stage.getByRole('region', { name: 'Palette preview', exact: true })
  const fullGroup = preview.getByRole('radiogroup', { name: 'Color', exact: true })
  const compactGroup = stage.getByRole('radiogroup', { name: 'Project colour', exact: true })

  await test.step('full 18-colour palette and compact subset expose readable colour names (never hex), single Tab stop and pointer selection', async () => {
    const fullRadios = fullGroup.getByRole('radio')
    const fullControls = fullGroup.locator('[data-slot="radio-group-item"][data-variant="swatch"]')
    await expect(fullRadios).toHaveCount(18)
    await expect(fullControls).toHaveCount(18)

    // Every swatch in the full palette exposes its readable name (never raw hex), removes dangling aria-labelledby,
    // carries its adaptive mark hue attribute, and paints as a 24px desktop pill.
    const fullMeta = await fullGroup.evaluate((node) => {
      const inputs = Array.from(node.querySelectorAll<HTMLInputElement>('input[data-slot="radio-group-item-input"]'))
      const controls = Array.from(node.querySelectorAll<HTMLElement>('[data-slot="radio-group-item"]'))
      return {
        names: inputs.map((el) => el.getAttribute('aria-label') ?? ''),
        labelledByCount: inputs.filter((el) => el.hasAttribute('aria-labelledby')).length,
        tabIndexes: inputs.map((el) => el.tabIndex),
        hues: controls.map((el) => el.getAttribute('data-mark-hue')),
        sizes: controls.map((el) => {
          const rect = el.getBoundingClientRect()
          return { w: Math.round(rect.width), h: Math.round(rect.height) }
        }),
      }
    })
    expect(fullMeta.names).toEqual([...PALETTE_NAMES])
    expect(fullMeta.names.every((name) => name.length > 0 && !HEX_PATTERN.test(name))).toBe(true)
    expect(fullMeta.labelledByCount).toBe(0)
    expect(fullMeta.hues).toEqual(Array.from({ length: 18 }, (_, i) => String(i + 1)))
    expect(fullMeta.tabIndexes.filter((t) => t === 0)).toHaveLength(1)
    expect(fullMeta.tabIndexes[10]).toBe(0)
    expect(fullMeta.sizes.every((s) => s.w === 24 && s.h === 24)).toBe(true)

    // Compact subset exposes 4 palette names plus a numbered fallback ('Color 5', never '#0f766e') for the custom hex.
    const compactMeta = await compactGroup.evaluate((node) => {
      const inputs = Array.from(node.querySelectorAll<HTMLInputElement>('input[data-slot="radio-group-item-input"]'))
      const controls = Array.from(node.querySelectorAll<HTMLElement>('[data-slot="radio-group-item"]'))
      return {
        names: inputs.map((el) => el.getAttribute('aria-label') ?? ''),
        labelledByCount: inputs.filter((el) => el.hasAttribute('aria-labelledby')).length,
        hues: controls.map((el) => el.getAttribute('data-mark-hue')),
      }
    })
    expect(compactMeta.names).toEqual([...COMPACT_NAMES])
    expect(compactMeta.names.every((name) => name.length > 0 && !HEX_PATTERN.test(name))).toBe(true)
    expect(compactMeta.labelledByCount).toBe(0)
    expect(compactMeta.hues).toEqual(['1', '5', '8', '11', null])

    const blue = swatchParts(fullGroup, 'Blue')
    const emerald = swatchParts(fullGroup, 'Emerald')
    const red = swatchParts(fullGroup, 'Red')

    await expect(blue.input).toHaveAttribute('aria-checked', 'true')
    await expect(blue.input).toBeChecked()
    await expect(blue.control).toHaveAttribute('data-state', 'checked')
    await expect(emerald.input).toHaveAttribute('aria-checked', 'false')
    await expect(emerald.control).toHaveAttribute('data-state', 'unchecked')
    await expect(telemetry).toContainText('palette:#297abc compact:#e34432 changes:0')

    // Distinct painted fills and detached selection ring (`box-shadow`) only on the checked swatch.
    const blueVisual = await blue.control.evaluate((el) => {
      const style = getComputedStyle(el)
      return { bg: style.backgroundColor, shadow: style.boxShadow }
    })
    const redVisual = await red.control.evaluate((el) => {
      const style = getComputedStyle(el)
      return { bg: style.backgroundColor, shadow: style.boxShadow }
    })
    expect(blueVisual.bg).not.toBe('rgba(0, 0, 0, 0)')
    expect(redVisual.bg).not.toBe('rgba(0, 0, 0, 0)')
    expect(blueVisual.bg).not.toBe(redVisual.bg)
    expect(blueVisual.shadow).not.toBe('none')
    expect(redVisual.shadow).toBe('none')

    // Pointer click targets the visible `[data-slot="radio-group-item"]` swatch control (not Ark's hidden `<input>`).
    await emerald.control.click()
    await expect(emerald.input).toHaveAttribute('aria-checked', 'true')
    await expect(emerald.input).toBeChecked()
    await expect(emerald.control).toHaveAttribute('data-state', 'checked')
    await expect(blue.input).toHaveAttribute('aria-checked', 'false')
    await expect(blue.input).not.toBeChecked()
    await expect(blue.control).toHaveAttribute('data-state', 'unchecked')
    await expect(telemetry).toContainText('palette:#2f9e6e')
    await expect(telemetry).toContainText('changes:1')

    // Pointer click on the compact subset's custom non-palette swatch selects it cleanly.
    const compactRed = swatchParts(compactGroup, 'Red')
    const compactCustom = swatchParts(compactGroup, 'Color 5')
    await expect(compactRed.input).toHaveAttribute('aria-checked', 'true')
    await compactCustom.control.click()
    await expect(compactCustom.input).toHaveAttribute('aria-checked', 'true')
    await expect(compactCustom.control).toHaveAttribute('data-state', 'checked')
    await expect(compactRed.input).toHaveAttribute('aria-checked', 'false')
    await expect(telemetry).toContainText('compact:#0f766e')

    // Controlled external update resets palette selection back to Blue.
    await stage.getByRole('button', { name: 'Reset palette', exact: true }).click()
    await expect(blue.input).toHaveAttribute('aria-checked', 'true')
    await expect(emerald.input).toHaveAttribute('aria-checked', 'false')
    await expect(telemetry).toContainText('palette:#297abc')
  })

  await test.step('a swatch that is not chosen previews its ring under the pointer and deepens it on a press, with motion off; its fill, which is data, stays', async () => {
    for (const [theme, scheme] of [['base', 'light'], ['lume', 'dark']] as const) {
      await setBenchState(page, { theme, scheme })
      const swatch = compactGroup.locator('[data-slot="radio-group-item"]').and(compactGroup.locator('[data-state="unchecked"]')).first()
      const looks = await pointerLooks(swatch)
      expectThreeLooks(looks, `${theme} ${scheme}`)
      expect([looks.hover.fill, looks.press.fill]).toEqual([looks.rest.fill, looks.rest.fill])
      const chosen = await pointerLooks(compactGroup.locator('[data-slot="radio-group-item"][data-state="checked"]'))
      expect(chosen.press).toEqual(chosen.rest)
    }
    await setBenchState(page, { theme: 'base', scheme: 'light' })
  })

  await test.step('in the high contrast colours of the system every swatch keeps its colour, and only the chosen one has the ring', async () => {
    const all = fullGroup.locator('[data-slot="radio-group-item"]')
    await expectSamplesKeepColor(all)
    await page.emulateMedia({ forcedColors: 'active' })
    const rings = await all.evaluateAll((els) => els.map((el) => ({ chosen: el.dataset.state === 'checked', ring: getComputedStyle(el).boxShadow !== 'none' })))
    expect(rings.filter(({ ring }) => ring)).toEqual([{ chosen: true, ring: true }])
    await page.emulateMedia({ forcedColors: 'none' })
  })

  await test.step('keyboard ArrowRight, ArrowLeft, wrap-around, End and Home keep the full focus outline inside the scroll viewport', async () => {
    const checkedFull = () => fullGroup.getByRole('radio', { checked: true })
    const burgundy = swatchParts(fullGroup, 'Burgundy')
    const red = swatchParts(fullGroup, 'Red')

    // ArrowRight moves Blue -> Slate; ArrowLeft moves Slate -> Blue.
    await checkedFull().press('ArrowRight')
    await expect(checkedFull()).toHaveAccessibleName('Slate')
    await expect(checkedFull()).toHaveAttribute('aria-checked', 'true')
    await expect(checkedFull()).toBeFocused()
    await expect(swatchParts(fullGroup, 'Slate').control).toHaveAttribute('data-focus-visible', '')
    await expect(telemetry).toContainText('palette:#6b7a8f')

    await checkedFull().press('ArrowLeft')
    await expect(checkedFull()).toHaveAccessibleName('Blue')
    await expect(checkedFull()).toHaveAttribute('aria-checked', 'true')
    await expect(checkedFull()).toBeFocused()
    await expect(telemetry).toContainText('palette:#297abc')

    // End jumps to Burgundy and keeps its full focus outline (outlineWidth + outlineOffset) inside the scroll viewport.
    await checkedFull().press('End')
    await expect(checkedFull()).toHaveAccessibleName('Burgundy')
    await expect(checkedFull()).toHaveAttribute('aria-checked', 'true')
    await expect(checkedFull()).toBeFocused()
    await expect(burgundy.control).toHaveAttribute('data-state', 'checked')
    await expect(burgundy.control).toHaveAttribute('data-focus-visible', '')
    await expect(telemetry).toContainText('palette:#b83a58')
    await expectCheckedFocusOutlineFits(preview)

    // ArrowRight wraps from Burgundy -> Red; ArrowLeft wraps from Red -> Burgundy.
    await checkedFull().press('ArrowRight')
    await expect(checkedFull()).toHaveAccessibleName('Red')
    await expect(checkedFull()).toHaveAttribute('aria-checked', 'true')
    await checkedFull().press('ArrowLeft')
    await expect(checkedFull()).toHaveAccessibleName('Burgundy')
    await expect(checkedFull()).toHaveAttribute('aria-checked', 'true')

    // Home jumps to Red and keeps its full focus outline inside the scroll viewport.
    await checkedFull().press('Home')
    await expect(checkedFull()).toHaveAccessibleName('Red')
    await expect(checkedFull()).toHaveAttribute('aria-checked', 'true')
    await expect(checkedFull()).toBeFocused()
    await expect(red.control).toHaveAttribute('data-state', 'checked')
    await expect(red.control).toHaveAttribute('data-focus-visible', '')
    await expect(telemetry).toContainText('palette:#e34432')
    await expectCheckedFocusOutlineFits(preview)

    // Single roving Tab stop stays on the newly checked swatch only.
    const tabIndexes = await fullGroup.evaluate((node) =>
      Array.from(node.querySelectorAll<HTMLInputElement>('input[data-slot="radio-group-item-input"]')).map((el) => el.tabIndex),
    )
    expect(tabIndexes.filter((t) => t === 0)).toHaveLength(1)
    expect(tabIndexes[0]).toBe(0)

    // Compact subset supports Home/End keyboard navigation as well.
    const checkedCompact = () => compactGroup.getByRole('radio', { checked: true })
    await checkedCompact().press('Home')
    await expect(checkedCompact()).toHaveAccessibleName('Red')
    await expect(telemetry).toContainText('compact:#e34432')
    await checkedCompact().press('End')
    await expect(checkedCompact()).toHaveAccessibleName('Color 5')
    await expect(telemetry).toContainText('compact:#0f766e')
  })

  await test.step('resizing container widths wraps swatches cleanly without overflow, keeps focus outline visible and passes responsive sweep', async () => {
    const desktopRows = await countSwatchRows(fullGroup)
    expect(desktopRows).toBe(1)

    let previousRows = desktopRows
    for (const width of [640, 340, 220]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)

      const scrollOverflow = await preview.evaluate((el) => el.scrollWidth - el.clientWidth)
      expect(scrollOverflow, `ScrollArea horizontal overflow at ${width}px`).toBeLessThanOrEqual(1)

      const allWithinBounds = await preview.evaluate((container) => {
        const bounds = container.getBoundingClientRect()
        return Array.from(container.querySelectorAll<HTMLElement>('[data-slot="radio-group-item"]')).every((swatch) => {
          const rect = swatch.getBoundingClientRect()
          return rect.left >= bounds.left - 0.5 && rect.right <= bounds.right + 0.5
        })
      })
      expect(allWithinBounds, `Swatches spilled outside ScrollArea at ${width}px`).toBe(true)

      const rows = await countSwatchRows(fullGroup)
      expect(rows, `Swatches should wrap into more rows at ${width}px`).toBeGreaterThan(previousRows)
      previousRows = rows

      if (width === 220) {
        // Even in the narrowest multi-row layout, End and Home focus outlines remain completely inside ScrollArea.
        await fullGroup.getByRole('radio', { checked: true }).press('End')
        await expect(fullGroup.getByRole('radio', { checked: true })).toHaveAccessibleName('Burgundy')
        await expectCheckedFocusOutlineFits(preview)
        await fullGroup.getByRole('radio', { checked: true }).press('Home')
        await expect(fullGroup.getByRole('radio', { checked: true })).toHaveAccessibleName('Red')
        await expectCheckedFocusOutlineFits(preview)
      }
    }
    await setStageWidth(page, null)

    // RTL reverses horizontal arrow direction (`ArrowLeft` advances forward Red -> Coral, `ArrowRight` returns).
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await fullGroup.getByRole('radio', { checked: true }).press('ArrowLeft')
    await expect(fullGroup.getByRole('radio', { checked: true })).toHaveAccessibleName('Coral')
    await fullGroup.getByRole('radio', { checked: true }).press('ArrowRight')
    await expect(fullGroup.getByRole('radio', { checked: true })).toHaveAccessibleName('Red')
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [640, 340, 220],
      preserveState: async () => {
        await expect(fullGroup.getByRole('radio', { checked: true })).toHaveAccessibleName('Red')
        await expect(compactGroup.getByRole('radio', { checked: true })).toHaveAccessibleName('Color 5')
        await expect(telemetry).toContainText('palette:#e34432')
        await expect(telemetry).toContainText('compact:#0f766e')
      },
    })
  })

  assertNoErrors()
})

test.describe('Swatches on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('44px coarse pointer targets, tap selection and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'swatches')
    const telemetry = stage.getByTestId('swatches-telemetry')
    const preview = stage.getByRole('region', { name: 'Palette preview', exact: true })
    const fullGroup = preview.getByRole('radiogroup', { name: 'Color', exact: true })
    const compactGroup = stage.getByRole('radiogroup', { name: 'Project colour', exact: true })

    // All 23 swatches (18 full + 5 compact) grow to 44px coarse-pointer targets and buttons expose 44px touch areas.
    await expectSwatchTouchTargets(stage, 23, 44)

    // Tap selection on visible `[data-slot="radio-group-item"]` updates both groups cleanly.
    const blue = swatchParts(fullGroup, 'Blue')
    const violet = swatchParts(fullGroup, 'Violet')
    await expect(blue.input).toHaveAttribute('aria-checked', 'true')
    await violet.control.tap()
    await expect(violet.input).toHaveAttribute('aria-checked', 'true')
    await expect(violet.control).toHaveAttribute('data-state', 'checked')
    await expect(blue.input).toHaveAttribute('aria-checked', 'false')
    await expect(telemetry).toContainText('palette:#7b68ee')

    const custom = swatchParts(compactGroup, 'Color 5')
    await custom.control.tap()
    await expect(custom.input).toHaveAttribute('aria-checked', 'true')
    await expect(custom.control).toHaveAttribute('data-state', 'checked')
    await expect(telemetry).toContainText('compact:#0f766e')

    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectSwatchTouchTargets(stage, 23, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
