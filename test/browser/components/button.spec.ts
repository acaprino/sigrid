// Per-component Playwright E2E suite for `Button` (behavior, interaction, resizing & adaptivity).
import { expect, test } from 'playwright/test'
import {
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectThreeLooks,
  expectTouchTargets,
  openBench,
  pointerLooks,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

test('Button behavior, interaction, resizing and adaptivity', async ({ page }) => {
  // Every variant is read at rest, under the pointer and pressed in several themes: longer than 30 s on a busy machine.
  test.slow()
  const { stage, assertNoErrors } = await openBench(page, 'button', { motion: 'premium' })
  const telemetry = stage.getByTestId('button-telemetry')

  await test.step('sizes render distinct real heights and inline button truncates on narrow containers', async () => {
    const xs = (await stage.getByTestId('size-xs').boundingBox())!
    const sm = (await stage.getByTestId('size-sm').boundingBox())!
    const md = (await stage.getByTestId('size-md').boundingBox())!
    const lg = (await stage.getByTestId('size-lg').boundingBox())!
    const icon = (await stage.getByTestId('size-icon').boundingBox())!
    expect(xs.height).toBeLessThan(sm.height)
    expect(sm.height).toBeLessThan(md.height)
    expect(lg.height).toBe(md.height)
    expect(Math.round(icon.width)).toBe(Math.round(icon.height))
    // An icon alone is a square. With a count beside it the button is as wide as both, so the digits stay inside its edge.
    const small = (await stage.getByTestId('size-icon-sm').boundingBox())!
    const counted = stage.getByTestId('size-icon-count')
    expect((await counted.boundingBox())!.height).toBe(small.height)
    expect((await counted.boundingBox())!.width).toBeGreaterThan(small.width)
    expect(await counted.evaluate((el) => {
      const box = el.getBoundingClientRect()
      return Array.from(el.querySelectorAll('svg, [data-slot="count"]')).every((part) => {
        const own = part.getBoundingClientRect()
        return own.left >= box.left && own.right <= box.right
      })
    }), 'icon and count inside the button').toBe(true)

    // `lg` differs from the default only by its label: the same side padding in a dense look and in a roomy one.
    for (const theme of ['margin', 'lume', 'base']) {
      await setBenchState(page, { theme })
      const pads = () => Promise.all(['size-md', 'size-lg'].map((id) => stage.getByTestId(id).evaluate((el) => getComputedStyle(el).paddingInline)))
      const [defaultPad, largePad] = await pads()
      expect(largePad, theme).toBe(defaultPad)
    }

    await setStageWidth(page, 220)
    const inlineText = stage.getByTestId('size-inline').locator('[data-slot="text"]')
    await expect(inlineText).not.toHaveAttribute('tabindex', '0')
    const inlineOverflow = await inlineText.evaluate((el) => el.scrollWidth > el.clientWidth)
    expect(inlineOverflow).toBe(true)
    await expectNoHorizontalOverflow(stage)
    await setStageWidth(page, null)
  })

  await test.step('async morph locks duplicate clicks, keeps stable geometry, handles success, refusal and rejection', async () => {
    const save = stage.getByTestId('primary-async')
    const resolveBtn = stage.getByRole('button', { name: 'Resolve async' })
    const refuseBtn = stage.getByRole('button', { name: 'Refuse async' })
    const rejectBtn = stage.getByRole('button', { name: 'Reject async' })

    expect(await save.getAttribute('data-morph')).toBe('')
    // The press spring scales the painted button while its space in the row must stay fixed.
    const layoutSize = () => save.evaluate((el: HTMLButtonElement) => [el.offsetWidth, el.offsetHeight])
    const idleSize = await layoutSize()
    const idleBox = (await save.boundingBox())!

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await save.click({ delay: 80 })
    await expect(save).toHaveAttribute('aria-busy', 'true')
    await expect(save).toHaveAttribute('aria-disabled', 'true')
    await expect(save).toHaveAttribute('data-morph-state', 'busy')
    // The box around the disc leaves no shadow of the full button behind.
    expect(await save.evaluate((el) => getComputedStyle(el).boxShadow)).toBe('none')
    // The wait covers the label and keeps it as the button's name.
    await expect(stage.getByRole('button', { name: 'Save changes', exact: true, disabled: true })).toHaveCount(1)
    expect(await layoutSize()).toEqual(idleSize)
    await expect.poll(async () => {
      const box = await save.boundingBox()
      return box && Math.abs(box.width - idleBox.width) <= 2 && Math.abs(box.height - idleBox.height) <= 1
    }).toBe(true)
    const surface = save.locator('[data-slot="button-morph-surface"]')
    await expect.poll(() => surface.evaluate(el => [...el.children].map(half => {
      const style = getComputedStyle(half, '::before')
      return style.translate !== 'none' && style.transitionProperty.includes('translate')
    }))).toEqual([true, true])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(save).not.toHaveAttribute('data-morph-motion')
    await expect.poll(() => surface.evaluate(el => [...el.children].map(half =>
      getComputedStyle(half, '::before').transitionDuration,
    ))).toEqual(['0s', '0s'])
    expect(await surface.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0)

    // Duplicate click while busy must be ignored.
    await save.click({ force: true })
    await expect(telemetry).toContainText('async:1')

    await resolveBtn.click()
    await expect(save).toHaveAttribute('data-morph-state', 'done')
    await expect(save).toContainText('Saved')
    await expect(save).not.toHaveAttribute('aria-busy', 'true')

    // Refusal (`false`) clears busy without entering done state.
    await save.click()
    await expect(save).toHaveAttribute('aria-busy', 'true')
    await refuseBtn.click()
    await expect(save).not.toHaveAttribute('aria-busy', 'true')
    await expect(save).not.toHaveAttribute('data-morph-state', 'done')
    await expect(telemetry).toContainText('async:2')

    // Rejection clears busy without unhandled error or false success.
    await save.click()
    await expect(save).toHaveAttribute('aria-busy', 'true')
    await rejectBtn.click()
    await expect(save).not.toHaveAttribute('aria-busy', 'true')
    await expect(save).not.toHaveAttribute('data-morph-state', 'done')
    await expect(telemetry).toContainText('async:3')

    // An action shorter than the wait of 300 ms is locked at once and never flashes the ring: it goes straight to done,
    // with motion on and off.
    for (const [i, motion] of (['premium', 'off'] as const).entries()) {
      await setBenchState(page, { motion })
      await expect(save).toHaveAttribute('data-morph-state', 'idle')
      const seen = await save.evaluate(async (el: HTMLButtonElement) => {
        const states: string[] = []
        const watch = new MutationObserver(() => states.push(`${el.dataset['morphState']}${el.ariaBusy === 'true' ? ' locked' : ''}`))
        watch.observe(el, { attributes: true, attributeFilter: ['data-morph-state', 'aria-busy'] })
        el.click()
        await new Promise((resolve) => setTimeout(resolve, 80))
        const finish = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Resolve async')!
        finish.click()
        await new Promise((resolve) => setTimeout(resolve, 500))
        watch.disconnect()
        return states
      })
      expect(seen[0], motion).toBe('idle locked')
      expect(seen, motion).toContain('done')
      expect(seen.filter((state) => state.startsWith('busy')), motion).toEqual([])
      await expect(telemetry).toContainText(`async:${4 + i}`)
      await expect(save).toHaveAttribute('data-morph-state', 'idle', { timeout: 3000 })
    }
    await setBenchState(page, { motion: 'premium' })
  })

  await test.step('hold ignores quick clicks, cancels on early release, commits on full hold and asChild keyboard hold survives pointer leave', async () => {
    const holdBtn = stage.getByTestId('hold-btn')
    await holdBtn.click()
    await expect(telemetry).toContainText('hold:0')

    const box = (await holdBtn.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await expect(holdBtn).toHaveAttribute('data-holding', '')
    await expect(holdBtn).toContainText('Keep holding…')
    await page.waitForTimeout(80)
    await page.mouse.up()
    await expect(holdBtn).not.toHaveAttribute('data-holding', '')
    await expect(telemetry).toContainText('hold:0')

    await page.mouse.down()
    await expect(telemetry).toContainText('hold:1', { timeout: 2000 })
    await page.mouse.up()
    await expect(holdBtn).toContainText('Sent')

    // The sweep runs from the start edge of the text to the whole button, written from the left or from the right.
    const sweep = () => holdBtn.evaluate((el) => getComputedStyle(el, '::before').clipPath)
    for (const [dir, closed] of [['rtl', 'inset(0px 0px 0px 100%)'], ['ltr', 'inset(0px 100% 0px 0px)']] as const) {
      await setBenchState(page, { dir })
      await expect.poll(sweep).toBe(closed)
      const at = (await holdBtn.boundingBox())!
      await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2)
      await page.mouse.down()
      await expect.poll(sweep, { intervals: [30], message: `${dir}: the sweep opens` }).toMatch(/^inset\(0(px)?( 0(px|%)?){0,3}\)$|^inset\((0px )*[0-4]?\d(\.\d+)?%/)
      await page.mouse.up()
    }

    // `asChild` keyboard Space hold survives pointer leaving the button and dispatches a live click.
    const asChildBtn = stage.getByRole('button', { name: 'Apply via keyboard' })
    await asChildBtn.click()
    await expect(telemetry).toContainText('asChild:none')
    await asChildBtn.focus()
    await page.keyboard.down(' ')
    const asChildBox = (await asChildBtn.boundingBox())!
    await page.mouse.move(asChildBox.x + asChildBox.width + 40, asChildBox.y + asChildBox.height + 40)
    await expect(telemetry).toContainText('asChild:click:0', { timeout: 1500 })
    await page.keyboard.up(' ')
  })

  await test.step('keyboard activation, pop toggle, disabledReason focus retention, magnetic pull, expandLabel and glass opt-in', async () => {
    const outline = stage.getByRole('button', { name: 'Outline' })
    await outline.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await expect(telemetry).toContainText('clicks:2')

    const like = stage.getByRole('button', { name: 'Like' })
    await like.click()
    await expect(like).toHaveAttribute('aria-pressed', 'true')
    await expect(like).toBeFocused()

    const blocked = stage.getByRole('button', { name: 'Book class' })
    // Off with a reason it keeps the pointer for its hint, and draws no answer to it. (Read before the press: a refused press marks the edge for a moment.)
    const looks = await pointerLooks(blocked)
    expect(looks.hover).toEqual(looks.rest)
    expect(looks.press).toEqual(looks.rest)
    await blocked.click({ force: true })
    await expect(telemetry).toContainText('blocked:0')
    await expect(page.getByText('Pick a time first').first()).toBeVisible()

    // Toggling `disabled` + `disabledReason` keeps keyboard focus on the same button.
    const stop = stage.getByRole('button', { name: 'Stop' })
    await stop.focus()
    await page.keyboard.press('Enter')
    await expect(stop).toHaveAttribute('aria-disabled', 'true')
    await expect(stop).toBeFocused()
    await stage.getByRole('button', { name: 'Restart' }).evaluate((el: HTMLButtonElement) => el.click())
    await expect(stop).not.toHaveAttribute('aria-disabled', 'true')
    await expect(stop).toBeFocused()

    // Magnetic button tracks pointer under premium motion (when prefers-reduced-motion is off) and disables under calm;
    // `<Button pop>` at rest never triggers the generic `[data-pop]` entrance keyframe (`pop-on`).
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    expect(await like.evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    const magnetic = stage.getByRole('button', { name: 'Upgrade plan' })
    await expect(magnetic).toHaveAttribute('data-magnetic', '')
    const magBox = (await magnetic.boundingBox())!
    await page.mouse.move(magBox.x + magBox.width - 2, magBox.y + magBox.height / 2)
    await expect(magnetic).toHaveAttribute('data-magnetic-active', '')
    await page.mouse.move(0, 0)
    await expect(magnetic).not.toHaveAttribute('data-magnetic-active', '')
    await setBenchState(page, { motion: 'calm' })
    await expect(magnetic).not.toHaveAttribute('data-magnetic', '')
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })

    // Expandable and glass opt-in attributes.
    const expand = stage.getByRole('button', { name: 'New project' })
    await expect(expand).toHaveAttribute('data-expandable', '')
    await expect(stage.getByRole('button', { name: 'Play media' })).toHaveAttribute('data-glass', 'dark')
    await expect(stage.getByRole('button', { name: 'Pause media' })).toHaveAttribute('data-glass', 'frosted')
    await expect(stage.getByRole('button', { name: 'Play media' })).toHaveCSS('backdrop-filter', /blur\(20px\)/)
    await expect(stage.getByRole('button', { name: 'Pause media' })).toHaveCSS('backdrop-filter', /blur\(28px\)/)
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(stage.getByRole('button', { name: 'Play media' })).toHaveCSS('backdrop-filter', 'none')
    await expect(stage.getByRole('button', { name: 'Pause media' })).toHaveCSS('backdrop-filter', 'none')
    await page.emulateMedia({ forcedColors: 'none' })
    await expect(stage.getByRole('button', { name: 'Plain control' })).not.toHaveAttribute('data-glass', /.+/)
  })

  await test.step('ActionDisplay defaults semantic icons to square icon buttons with Tooltip, protects destructive verbs (R3) and supports per-button overrides', async () => {
    const done = stage.getByTestId('action-done')
    const remove = stage.getByTestId('action-remove')
    const del = stage.getByTestId('action-delete')
    const override = stage.getByTestId('action-override')

    // Default 'icons': square target, accessible name, Tooltip on focus; R3 keeps destructive verb visible.
    await expect(done).toHaveAttribute('data-action-display', 'icons')
    await expect(done).toHaveAttribute('aria-label', 'Done')
    const doneIconBox = (await done.boundingBox())!
    expect(Math.round(doneIconBox.width)).toBe(Math.round(doneIconBox.height))
    await done.focus()
    await expect(page.locator('[data-slot="tooltip-content"]', { hasText: 'Done' })).toBeVisible()

    await expect(remove).toHaveAttribute('data-action-display', 'icons')
    await expect(del).toHaveAttribute('data-action-display', 'both')
    await expect(del).toContainText('Delete item')
    await expect(override).toHaveAttribute('data-action-display', 'both')
    await expect(override).toContainText('Pinned both')

    // Switch to 'both': Done widens to show icon + text; override stays 'both'.
    await stage.getByTestId('action-mode-both').click()
    await expect(done).toHaveAttribute('data-action-display', 'both')
    await expect(done).toContainText('Done')
    const doneBothBox = (await done.boundingBox())!
    expect(doneBothBox.width).toBeGreaterThan(doneIconBox.width + 16)

    // Switch to 'labels': Done drops icon SVG and renders label alone; per-button override stays 'both'.
    await stage.getByTestId('action-mode-labels').click()
    await expect(done).toHaveAttribute('data-action-display', 'labels')
    await expect(done).toContainText('Done')
    await expect(done.locator('svg')).toHaveCount(0)
    await expect(override).toHaveAttribute('data-action-display', 'both')
    await expect(override.locator('svg')).toHaveCount(1)

    // Restore default 'icons' for subsequent responsive sweep.
    await stage.getByTestId('action-mode-icons').click()
    await expect(done).toHaveAttribute('data-action-display', 'icons')
  })

  await test.step('resizing viewport and container preserves toggle state, focus and audit cleanliness in light, dark and RTL', async () => {
    const like = stage.getByRole('button', { name: 'Like' })
    await like.focus()
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      audit: {
        // Glass buttons are designed for dark/photo media surfaces, not flat neutral paper.
        ignore: [{ selector: '[data-glass]', rule: 'contrast', reason: 'Glass button intended for media overlays' }],
      },
      preserveState: async () => {
        await expect(like).toHaveAttribute('aria-pressed', 'true')
        await expect(like).toBeFocused()
      },
    })
  })

  await test.step('a chrome that repaints the outline button keeps its hover, press and toggled fills (R5)', async () => {
    // Tactile (Kinetic), quiet (Ashfall) and instrument (Neotokyo) each restyle the resting outline button outside the
    // cascade layers: the three states must still read, in both schemes.
    const fill = (testId: string) => stage.getByTestId(testId).evaluate((el) => getComputedStyle(el).backgroundColor)
    const chosenMode = await stage.locator('[data-testid^="action-mode-"][aria-pressed="true"]').getAttribute('data-testid')
    const restMode = await stage.locator('[data-testid^="action-mode-"][aria-pressed="false"]').first().getAttribute('data-testid')
    for (const theme of ['kinetic', 'ashfall', 'neotokyo']) {
      for (const scheme of ['light', 'dark'] as const) {
        await setBenchState(page, { theme, scheme })
        await page.mouse.move(0, 0)
        await waitFrames(page, 2)
        const rest = await fill(restMode!)
        expect(await fill(chosenMode!), `${theme} ${scheme} toggled`).not.toBe(rest)
        await stage.getByTestId(restMode!).hover()
        await expect.poll(() => fill(restMode!), { message: `${theme} ${scheme} hover` }).not.toBe(rest)
        const hovered = await fill(restMode!)
        await stage.getByTestId(restMode!).evaluate((el) => el.setAttribute('data-force', 'active'))
        await expect.poll(() => fill(restMode!), { message: `${theme} ${scheme} press` }).not.toBe(hovered)
        expect(await fill(restMode!)).not.toBe(rest)
        await stage.getByTestId(restMode!).evaluate((el) => el.removeAttribute('data-force'))
        // An error keeps its red edge, at rest and under the pointer, on a button the theme repaints. (One rule for both schemes.)
        if (scheme === 'light') {
          const flagged = stage.getByTestId('size-md')
          const plainEdge = await flagged.evaluate((el) => getComputedStyle(el).borderTopColor)
          await flagged.evaluate((el) => el.setAttribute('aria-invalid', 'true'))
          const error = await pointerLooks(flagged)
          expect(error.rest.edge, `${theme} ${scheme} error edge`).not.toBe(plainEdge)
          expect([error.hover.edge, error.press.edge], `${theme} ${scheme} error edge under the pointer`).toEqual([error.rest.edge, error.rest.edge])
          await flagged.evaluate((el) => el.removeAttribute('aria-invalid'))
        }
        // A `morph` button is drawn by its capsule alone: the box around it would stay behind the shrinking disc.
        const box = await stage.getByTestId('morph-outline').evaluate((el) => {
          const style = getComputedStyle(el)
          return [style.backgroundColor, style.borderTopColor]
        })
        expect(box, `${theme} ${scheme} morph box`).toEqual(['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)'])
        // A toggle the pointer still rests on keeps its chosen fill.
        await stage.getByTestId(chosenMode!).hover()
        await waitFrames(page, 2)
        expect(await fill(chosenMode!), `${theme} ${scheme} toggled under the pointer`).not.toBe(await fill(restMode!))
      }
    }
    // Where the resting button is the Button's own, its fill stays opaque and moves as far, and a strong edge is never
    // weaker under the pointer (Margin).
    const outline = stage.getByTestId('size-md')
    for (const [theme, scheme] of [['base', 'light'], ['base', 'dark'], ['margin', 'dark'], ['lume', 'dark']] as const) {
      await setBenchState(page, { theme, scheme })
      const looks = await pointerLooks(outline)
      expectThreeLooks(looks, `outline ${theme} ${scheme}`)
      for (const fill of [looks.hover.fill, looks.press.fill]) expect(fill).not.toMatch(/rgba|\/ /)
      expect(await contrastOf(page, looks.hover.fill, looks.rest.fill), `outline ${theme} ${scheme}`).toBeGreaterThan(1.05)
      if (theme === 'margin') {
        const [atRest, hovered] = [await contrastOf(page, looks.rest.edge, looks.rest.fill), await contrastOf(page, looks.hover.edge, looks.rest.fill)]
        expect(hovered).toBeGreaterThan(atRest)
        // The edge of an error is not repainted by the stronger one.
        await outline.evaluate((el) => el.setAttribute('aria-invalid', 'true'))
        const invalid = await pointerLooks(outline)
        expect([invalid.hover.edge, invalid.press.edge]).toEqual([invalid.rest.edge, invalid.rest.edge])
        await outline.evaluate((el) => el.removeAttribute('aria-invalid'))
      }
      // A toggle that is on takes the same two steps over its own tint, in every variant.
      for (const [name, toggled] of [['ghost', stage.getByTestId('toggled-ghost')], ['outline', stage.locator('[data-testid^="action-mode-"][aria-pressed="true"]')]] as const) {
        const on = await pointerLooks(toggled)
        expect(on.hover.fill, `toggled ${name} ${theme} ${scheme}`).not.toBe(on.rest.fill)
        expect(on.press.fill, `toggled ${name} ${theme} ${scheme}`).not.toBe(on.hover.fill)
        expect(on.press.fill, `toggled ${name} ${theme} ${scheme} is not the press of an untoggled one`).not.toBe(looks.press.fill)
        // Disabled and still in the Tab order (a disabled reason), it stays as it is.
        await toggled.evaluate((el) => el.setAttribute('data-disabled', ''))
        const off = await pointerLooks(toggled)
        expect([off.hover.fill, off.press.fill], `disabled toggled ${name} ${theme} ${scheme}`).toEqual([off.rest.fill, off.rest.fill])
        await toggled.evaluate((el) => el.removeAttribute('data-disabled'))
      }
      // The capsule of `morph` paints the fill of its variant: it has the variant's states too.
      for (const id of ['morph-outline', 'morph-secondary']) {
        const button = stage.getByTestId(id)
        expectThreeLooks(await pointerLooks(button, { painted: button.locator('[data-slot="button-morph-surface"] > span').first(), pseudo: '::before' }), `${id} ${theme} ${scheme}`)
      }
    }
    await page.mouse.move(0, 0)
    await setBenchState(page, { theme: 'base', scheme: 'light' })
  })

  assertNoErrors()
})

test.describe('Button on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'button')
    const outline = stage.getByRole('button', { name: 'Outline' })
    await outline.tap()
    await expect(stage.getByTestId('button-telemetry')).toContainText('clicks:1')

    // A deliberate press gets the same 44px as the others: what answers is measured, not the size of the area drawn.
    const hit = await stage.getByTestId('hold-btn').evaluate((el) => {
      el.scrollIntoView({ block: 'center' })
      const box = el.getBoundingClientRect()
      let answers = 0
      for (let y = box.top - 12; y <= box.bottom + 12; y += 1) if (document.elementFromPoint(box.left + box.width / 2, y)?.closest('button') === el) answers += 1
      return answers
    })
    expect(hit).toBeGreaterThanOrEqual(43)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    const auditOpts = {
      touch: true,
      ignore: [{ selector: '[data-glass]', rule: 'contrast' as const, reason: 'Glass button intended for media overlays' }],
    }
    await expectCleanAudit(page, auditOpts)

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, auditOpts)

    assertNoErrors()
  })
})
