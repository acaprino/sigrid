// Per-component Playwright E2E suite for `SpeedDial` and `HoverCard` (Quick add parity with `test/interaction.test.tsx`,
// keyboard menu navigation & disabled skipping, animated motion opt-in, RTL placement, HoverCard hover/grace/active/
// Escape/interactive link & button, edge positioning, narrow resizing, and 44px mobile touch adaptivity).
import { expect, test, type Locator } from 'playwright/test'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  getInteractionEvents,
  openBench,
  pressWithoutMotion,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

/** One frame of a SpeedDial: whether it is open, its menu, and each pill's opacity, vertical offset and scale. */
type DialFrame = { expanded: string | null; menu: boolean; inert: boolean; items: { name: string; opacity: number; y: number; scale: number }[] }

/** Records the dial every frame for 600ms from now; start it before the gesture and await it after. */
function watchDial(root: Locator): Promise<DialFrame[]> {
  return root.evaluate(
    (el) =>
      new Promise<DialFrame[]>((done) => {
        const frames: DialFrame[] = []
        const start = performance.now()
        const frame = () => {
          const menu = el.querySelector('[data-slot="speed-dial-menu"]')
          frames.push({
            expanded: el.querySelector('[data-slot="speed-dial-trigger"]')!.getAttribute('aria-expanded'),
            menu: menu !== null,
            inert: menu?.hasAttribute('inert') ?? false,
            items: [...el.querySelectorAll<HTMLElement>('[data-slot="speed-dial-item"]')].map((item) => {
              // Whether it moves by `transform` or by the `translate` and `scale` properties.
              const style = getComputedStyle(item)
              const matrix = new DOMMatrix(style.transform)
              const y = matrix.m42 + (style.translate === 'none' ? 0 : parseFloat(style.translate.split(' ')[1] ?? '0'))
              const scale = matrix.m11 * (style.scale === 'none' ? 1 : parseFloat(style.scale))
              return { name: item.textContent ?? '', opacity: Number(style.opacity), y, scale: Math.round(scale * 1000) / 1000 }
            }),
          })
          if (performance.now() - start < 600) requestAnimationFrame(frame)
          else done(frames)
        }
        requestAnimationFrame(frame)
      }),
  )
}

test('SpeedDial and HoverCard behavior, keyboard, animated motion, edge positioning, RTL and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'speed-dial')
  const telemetry = stage.getByTestId('speed-dial-telemetry')

  const quickWrap = stage.getByTestId('quick-add-dial')
  const quickRoot = quickWrap.locator('[data-slot="speed-dial"]')
  const quickTrigger = quickRoot.locator('[data-slot="speed-dial-trigger"]')
  const quickMenu = quickRoot.locator('[data-slot="speed-dial-menu"]')

  const downWrap = stage.getByTestId('down-dial')
  const downRoot = downWrap.locator('[data-slot="speed-dial"]')
  const downTrigger = downRoot.locator('[data-slot="speed-dial-trigger"]')

  await test.step('SpeedDial covers interaction parity, keyboard ArrowUp/ArrowDown/Home/End/Escape, disabled skip, outside click and radial layout', async () => {
    // Parity with `test/interaction.test.tsx`: trigger 'Quick add' opens menu with ['Voice note', 'Write'], selects 'Voice note', and closes.
    const namedClosedTrigger = stage.getByRole('button', { name: 'Quick add', exact: true })
    await expect(namedClosedTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(quickRoot).toHaveAttribute('data-state', 'closed')

    await namedClosedTrigger.click()
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(quickRoot).toHaveAttribute('data-state', 'open')
    await expect(quickMenu).toBeVisible()

    const items = quickMenu.getByRole('menuitem')
    await expect(items).toHaveText(['Voice note', 'Write'])

    await quickMenu.getByRole('menuitem', { name: 'Voice note' }).click()
    await expect(telemetry).toContainText('quick:voice')
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(quickMenu).toHaveCount(0)
    await expect(quickTrigger).toBeFocused()

    // Keyboard open with ArrowUp focuses the item closest to the trigger ('Write'), then cycles ArrowUp/ArrowDown/Home/End and activates with Enter.
    await page.keyboard.press('ArrowUp')
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(quickMenu.getByRole('menuitem', { name: 'Write' })).toBeFocused()

    await page.keyboard.press('ArrowUp')
    await expect(quickMenu.getByRole('menuitem', { name: 'Voice note' })).toBeFocused()

    await page.keyboard.press('ArrowDown')
    await expect(quickMenu.getByRole('menuitem', { name: 'Write' })).toBeFocused()

    await page.keyboard.press('Home')
    await expect(quickMenu.getByRole('menuitem', { name: 'Voice note' })).toBeFocused()

    await page.keyboard.press('End')
    await expect(quickMenu.getByRole('menuitem', { name: 'Write' })).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('quick:voice,write')
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(quickTrigger).toBeFocused()

    // Escape closes the open dial and restores focus to the trigger.
    await quickTrigger.click()
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(quickTrigger).toBeFocused()

    // Outside click dismisses an open dial cleanly.
    await quickTrigger.click()
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'true')
    await stage.getByTestId('outside-target').click()
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'false')

    // Downward outline SpeedDial skips disabled items during arrow navigation and exposes destructive tone.
    await downTrigger.focus()
    await page.keyboard.press('ArrowDown')
    await expect(downTrigger).toHaveAttribute('aria-expanded', 'true')
    const downMenu = downRoot.locator('[data-slot="speed-dial-menu"]')
    await expect(downMenu.getByRole('menuitem', { name: 'New note' })).toBeFocused()

    await page.keyboard.press('ArrowDown')
    await expect(downMenu.getByRole('menuitem', { name: 'Share link' })).toBeFocused()

    await page.keyboard.press('End')
    const deleteItem = downMenu.getByRole('menuitem', { name: 'Delete draft' })
    await expect(deleteItem).toBeFocused()
    await expect(deleteItem).toHaveAttribute('data-tone', 'destructive')

    await page.keyboard.press('Home')
    await expect(downMenu.getByRole('menuitem', { name: 'New note' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('down:note')
    await expect(downTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(downTrigger).toBeFocused()

    // Radial quarter-circle mode opens cleanly within the stage and closes on Escape.
    await stage.getByRole('button', { name: 'Radial layout' }).click()
    await downTrigger.click()
    await expect(downRoot).toHaveAttribute('data-radial', 'true')
    await expectNoHorizontalOverflow(stage)
    // The name of a compact target shows on keyboard focus, on hover and while a finger aims at it, and only then.
    const names = downMenu.locator('[data-slot="speed-dial-label"]')
    const seen = () => names.evaluateAll((all) => all.filter((el) => getComputedStyle(el).opacity === '1').map((el) => el.textContent))
    await downMenu.getByRole('menuitem', { name: 'New note' }).hover()
    await expect.poll(seen).toEqual(['New note'])
    await page.mouse.move(5, 5)
    await expect.poll(seen).toEqual([])
    await downTrigger.focus()
    await page.keyboard.press('ArrowDown')
    await expect.poll(seen).toEqual(['New note'])
    await page.keyboard.press('Escape')
    await expect(downTrigger).toHaveAttribute('aria-expanded', 'false')
    const knob = (await downTrigger.boundingBox())!
    await page.mouse.move(knob.x + 24, knob.y + 24)
    await page.mouse.down()
    await page.mouse.move(knob.x + 24, knob.y + 104, { steps: 4 })
    await expect.poll(seen).toEqual(['Delete draft'])
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(downTrigger).toHaveAttribute('aria-expanded', 'false')
    await stage.getByRole('button', { name: 'Radial layout' }).click()
  })

  await test.step('SpeedDial animated mode respects reducedMotion, drives morph + staggered transitions, and emits bridge events', async () => {
    // Under Playwright's default `reducedMotion: 'reduce'`, `data-motion` stays off.
    await expect(quickRoot).not.toHaveAttribute('data-motion', '')

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    await expect(quickRoot).toHaveAttribute('data-motion', '')

    await clearInteractionEvents(page)
    await quickTrigger.click()
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'true')

    const morph = quickTrigger.locator('[data-slot="morph-icon"]')
    await expect(morph).toHaveAttribute('data-active', '')
    await expect(morph).toHaveAttribute('data-morph-motion', '')

    // Close, then open again with the motion chunk in place, watching every frame: the pills arrive one after the other,
    // the one nearest the trigger first, rising from below and a little smaller, and settle at rest.
    await quickTrigger.click()
    await expect(quickMenu).toHaveCount(0)
    await page.waitForFunction(() => performance.getEntriesByType('resource').some((entry) => /motion-impl/.test(entry.name)))
    await waitFrames(page, 3)
    let watching = watchDial(quickRoot)
    await quickTrigger.click()
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'true')
    const arrival = (await watching).filter((frame) => frame.menu)
    const [write, voice] = [(frame: DialFrame) => frame.items.find((i) => i.name === 'Write')!, (frame: DialFrame) => frame.items.find((i) => i.name === 'Voice note')!]
    expect(voice(arrival[0]!).opacity, 'the far pill starts faded').toBeLessThan(0.5)
    expect(arrival.some((frame) => write(frame).opacity > voice(frame).opacity + 0.05), 'the pill nearest the trigger comes first').toBe(true)
    expect(arrival.some((frame) => write(frame).y > 1 && write(frame).scale < 1), 'a pill rises from below, a little smaller').toBe(true)
    expect(arrival.at(-1)!.items.map((i) => [i.opacity, Math.round(i.y), i.scale])).toEqual([[1, 0, 1], [1, 0, 1]])

    // Closing lets the choices leave before the menu is taken away: all together, inert meanwhile, then gone.
    watching = watchDial(quickRoot)
    await quickMenu.getByRole('menuitem', { name: 'Voice note' }).click()
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(quickMenu).toHaveCount(0)
    const leave = (await watching).filter((frame) => frame.expanded === 'false' && frame.menu)
    expect(leave.length, 'the menu stays for its exit').toBeGreaterThan(0)
    expect(leave.every((frame) => frame.inert), 'the leaving menu is inert').toBe(true)
    expect(leave.some((frame) => frame.items.every((i) => i.opacity < 1 && i.scale < 1)), 'the pills fade and shrink').toBe(true)
    expect(leave.every((frame) => Math.abs(write(frame).opacity - voice(frame).opacity) < 0.2), 'no stagger on the way out').toBe(true)
    const events = await getInteractionEvents(page)
    expect(events.some((e) => e.kind === 'commit' && e.tone === 'toggle')).toBe(true)
    expect(events.some((e) => e.kind === 'commit' && e.tone === 'commit' && e.label === 'Voice note')).toBe(true)

    await setBenchState(page, { motion: 'off' })
    await expect(quickRoot).not.toHaveAttribute('data-motion', '')

    // With nothing moving the menu is taken away in the same frame it closes: it never waits while leaving.
    await pressWithoutMotion(quickTrigger)
    await expect(morph).toHaveCSS('rotate', '45deg')
    await expect(quickMenu).toBeVisible()
    await expect(quickMenu.locator('[data-slot="speed-dial-item"][style*="opacity"]')).toHaveCount(0)
    watching = watchDial(quickRoot)
    await page.keyboard.press('Escape')
    await expect(quickMenu).toHaveCount(0)
    expect((await watching).filter((frame) => frame.expanded === 'false' && frame.menu)).toEqual([])
    await expect(morph).toHaveCSS('rotate', 'none')
    await expect(quickTrigger).toBeFocused()
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  await test.step('HoverCard opens on hover after delay, survives trigger-to-card pointer bridge, runs interactive button & link, supports keyboard disclosure, Escape and edge positioning', async () => {
    const contactTrigger = stage.getByRole('button', { name: 'Elena Vance' })
    const contactCard = page.getByRole('dialog', { name: 'Contact details' })
    const outsideTarget = stage.getByTestId('outside-target')

    // Focusing the disclosure trigger via keyboard alone does not pop open a preview unintentionally;
    // pressing Enter opens it in explicit active mode and moves focus into the card.
    await contactTrigger.focus()
    await expect(contactTrigger).toBeFocused()
    await page.waitForTimeout(520)
    await expect(contactCard).toHaveCount(0)

    await page.keyboard.press('Enter')
    await expect(contactCard).toBeVisible()
    await expect(contactCard).toBeFocused()

    await page.keyboard.press('Tab')
    const msgBtn = contactCard.getByRole('button', { name: 'Send message' })
    await expect(msgBtn).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('hover:message')

    await page.keyboard.press('Escape')
    await expect(contactCard).toBeHidden()
    await expect(contactTrigger).toBeFocused()

    // Pointer hover opens preview after the 450ms tooltip delay without stealing focus from an unrelated control.
    await outsideTarget.focus()
    await expect(outsideTarget).toBeFocused()
    await page.mouse.move(5, 5)
    await contactTrigger.hover()
    await expect(contactCard).toBeVisible({ timeout: 2000 })
    await expect(outsideTarget).toBeFocused()

    // Moving the pointer across the gap from trigger onto the card cancels the 260ms close timer and keeps the card open.
    const cardBox = (await contactCard.boundingBox())!
    await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + cardBox.height / 2)
    await page.waitForTimeout(360)
    await expect(contactCard).toBeVisible()

    // Leaving both trigger and card closes the preview cleanly after the close grace period.
    await page.mouse.move(5, 5)
    await expect(contactCard).toBeHidden({ timeout: 2000 })

    // Re-open by hover, move onto card, and click both the interactive button and the interactive link inside.
    await contactTrigger.hover()
    await expect(contactCard).toBeVisible({ timeout: 2000 })
    const hoveredBox = (await contactCard.boundingBox())!
    await page.mouse.move(hoveredBox.x + hoveredBox.width / 2, hoveredBox.y + hoveredBox.height / 2)
    await contactCard.getByRole('button', { name: 'Send message' }).click()
    await contactCard.getByRole('link', { name: 'View profile' }).click()
    await expect(telemetry).toContainText('hover:message,message,profile')
    await page.keyboard.press('Escape')
    await expect(contactCard).toBeHidden()

    // Hover preview also closes immediately on Escape while focus remains outside the card.
    await outsideTarget.focus()
    await page.mouse.move(5, 5)
    await contactTrigger.hover()
    await expect(contactCard).toBeVisible({ timeout: 2000 })
    await page.keyboard.press('Escape')
    await expect(contactCard).toBeHidden()
    await page.mouse.move(5, 5)

    // Edge-positioned HoverCard flips/clamps completely inside the viewport and keeps its action clickable.
    const edgeTrigger = stage.getByRole('button', { name: 'Edge card' })
    const edgeCard = page.getByRole('dialog', { name: 'Edge preview' })
    await edgeTrigger.hover()
    await expect(edgeCard).toBeVisible({ timeout: 2000 })
    await expect(edgeCard).toBeInViewport({ ratio: 1 })
    await edgeCard.getByRole('button', { name: 'Open summary' }).click()
    await expect(telemetry).toContainText('edge:1')
    await page.keyboard.press('Escape')
    await expect(edgeCard).toBeHidden()
    await page.mouse.move(5, 5)
  })

  await test.step('RTL alignment, narrow widths [720, 360, 260] and full responsive audit stay clean', async () => {
    // LTR: Quick add sits at the right end and its `end-0` menu opens inward to the left.
    await quickTrigger.click()
    await expect(quickMenu).toBeVisible()
    const stageLtr = (await stage.boundingBox())!
    const triggerLtr = (await quickTrigger.boundingBox())!
    const menuLtr = (await quickMenu.boundingBox())!
    expect(Math.abs((menuLtr.x + menuLtr.width) - (triggerLtr.x + triggerLtr.width))).toBeLessThanOrEqual(2)
    expect(menuLtr.x).toBeGreaterThanOrEqual(stageLtr.x - 1.5)
    await expectCleanAudit(page)

    // Narrow container widths keep open SpeedDial menu inside stage without horizontal overflow.
    for (const width of [720, 360, 260]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }

    // RTL: Quick add mirrors to the left end and its `end-0` menu aligns to the left edge, opening inward to the right.
    await setStageWidth(page, null)
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    const stageRtl = (await stage.boundingBox())!
    const triggerRtl = (await quickTrigger.boundingBox())!
    const menuRtl = (await quickMenu.boundingBox())!
    expect(Math.abs(menuRtl.x - triggerRtl.x)).toBeLessThanOrEqual(2)
    expect(menuRtl.x + menuRtl.width).toBeLessThanOrEqual(stageRtl.x + stageRtl.width + 1.5)
    await expectNoHorizontalOverflow(stage)

    await quickTrigger.click()
    await expect(quickMenu).toHaveCount(0)

    // HoverCard edge preview also stays fully in viewport under RTL and narrow widths.
    const edgeTrigger = stage.getByRole('button', { name: 'Edge card' })
    const edgeCard = page.getByRole('dialog', { name: 'Edge preview' })
    await edgeTrigger.click()
    await expect(edgeCard).toBeVisible()
    await expect(edgeCard).toBeInViewport({ ratio: 1 })
    await setStageWidth(page, 260)
    await expect(edgeCard).toBeInViewport({ ratio: 1 })
    await expectNoHorizontalOverflow(stage)
    await page.keyboard.press('Escape')
    await expect(edgeCard).toBeHidden()
    await setStageWidth(page, null)
    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 260],
      preserveState: async () => {
        await expect(quickTrigger).toBeVisible()
        await expect(stage.getByRole('button', { name: 'Elena Vance' })).toBeVisible()
      },
    })
  })

  assertNoErrors()
})

test.describe('SpeedDial and HoverCard on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap flows, 44px touch targets, viewport clamping and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'speed-dial')
    const telemetry = stage.getByTestId('speed-dial-telemetry')
    const quickRoot = stage.getByTestId('quick-add-dial').locator('[data-slot="speed-dial"]')
    const quickTrigger = quickRoot.locator('[data-slot="speed-dial-trigger"]')
    const quickMenu = quickRoot.locator('[data-slot="speed-dial-menu"]')

    // Tap SpeedDial trigger -> opens menu cleanly with 44px touch targets and zero overflow.
    await quickTrigger.tap()
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(quickMenu).toBeVisible()
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await quickMenu.getByRole('menuitem', { name: 'Voice note' }).tap()
    await expect(telemetry).toContainText('quick:voice')
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'false')

    // Tap HoverCard disclosure opens preview in active mode within the 390px viewport with 44px touch targets.
    const contactTrigger = stage.getByRole('button', { name: 'Elena Vance' })
    const contactCard = page.getByRole('dialog', { name: 'Contact details' })
    await contactTrigger.tap()
    await expect(contactCard).toBeVisible()
    await expect(contactCard).toBeInViewport({ ratio: 1 })
    await expectNoHorizontalOverflow(contactCard)
    await expectTouchTargets(contactCard, 44)
    await expectCleanAudit(page, { touch: true })

    await contactCard.getByRole('button', { name: 'Send message' }).tap()
    await expect(telemetry).toContainText('hover:message')
    await page.keyboard.press('Escape')
    await expect(contactCard).toBeHidden()

    // Edge HoverCard clamps inside the 390px viewport as well.
    const edgeTrigger = stage.getByRole('button', { name: 'Edge card' })
    const edgeCard = page.getByRole('dialog', { name: 'Edge preview' })
    await edgeTrigger.tap()
    await expect(edgeCard).toBeVisible()
    await expect(edgeCard).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Escape')
    await expect(edgeCard).toBeHidden()

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await quickTrigger.tap()
    await expect(quickMenu).toBeVisible()
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })
    await quickTrigger.tap()
    await expect(quickTrigger).toHaveAttribute('aria-expanded', 'false')

    assertNoErrors()
  })
})
