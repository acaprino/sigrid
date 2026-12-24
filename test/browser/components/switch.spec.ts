// Per-component Playwright E2E suite for `Switch` (controlled/uncontrolled, keyboard Space, disabled, invalid,
// custom color, opt-in bouncy + size="lg", real Web Audio cue, resizing & mobile touch adaptivity).
import { expect, test, type Locator } from 'playwright/test'
import {
  clearInteractionEvents,
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectThreeLooks,
  getAudioSpy,
  getInteractionEvents,
  installAudioSpy,
  openBench,
  pointerLooks,
  resetAudioSpy,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

/** Resolves the hidden switch input alongside its clickable Ark `<label data-slot="switch">`, track and thumb. */
function switchParts(container: Locator, name: string | RegExp) {
  const input = container.getByRole('switch', { name, exact: typeof name === 'string' })
  const root = input.locator('..')
  const control = root.locator('[data-slot="switch-control"]')
  const thumb = root.locator('[data-slot="switch-thumb"]')
  const label = root.locator('[data-slot="switch-label"]')
  return { input, root, control, thumb, label }
}

/**
 * Verifies 44px touch targets on coarse-pointer viewports across enabled `[data-slot="switch-control"]` tracks
 * (whose `pointer-coarse:after:-inset-3` expands the hit target around Ark's visually-hidden `<input role="switch">`)
 * and enabled buttons. The words of a labelled switch answer too: its whole label is a row 44px tall.
 */
async function expectSwitchTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      '[data-slot="switch-control"]:not([data-disabled]), [data-slot="switch"]:has([data-slot="switch-label"]):not([data-disabled]), button:not(:disabled)',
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
        const name =
          el.closest('[data-slot="switch"]')?.textContent?.trim() ||
          el.closest('[data-slot="switch"]')?.querySelector('input')?.getAttribute('aria-label') ||
          el.getAttribute('aria-label') ||
          el.textContent?.trim() ||
          el.tagName
        issues.push(`${name} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('Switch behavior, bouncy opt-in, audio cue, resizing and adaptivity', async ({ page }) => {
  await installAudioSpy(page)
  const { stage, audioRequests, assertNoErrors } = await openBench(page, 'switch', {
    motion: 'premium',
    sound: true,
  })
  const telemetry = stage.getByTestId('switch-telemetry')

  const controlled = switchParts(stage, 'Automatic backups')
  const uncontrolled = switchParts(stage, 'Email notifications')
  const disabled = switchParts(stage, 'Maintenance lock')
  const invalid = switchParts(stage, 'Accept terms')
  const bouncy = switchParts(stage, 'Living room')
  const plain = switchParts(stage, 'Plain switch')
  const defaultAccent = switchParts(stage, 'Default accent')
  const redAccent = switchParts(stage, 'Red accent')
  const tealAccent = switchParts(stage, 'Teal hex accent')
  const longSwitch = switchParts(stage, /Automatically synchronize offline field recordings/)

  await test.step('controlled and uncontrolled toggles, Space keyboard activation, disabled guard, invalid aria-invalid and custom colors work', async () => {
    // Controlled switch starts off; clicking the Ark `<label data-slot="switch">` turns it on and translates the thumb.
    await expect(controlled.input).not.toBeChecked()
    await expect(controlled.root).toHaveAttribute('data-state', 'unchecked')
    const uncheckedThumb = (await controlled.thumb.boundingBox())!

    await controlled.root.click()
    await expect(controlled.input).toBeChecked()
    await expect(stage.getByRole('switch', { name: 'Automatic backups', exact: true, checked: true })).toHaveCount(1)
    await expect(controlled.root).toHaveAttribute('data-state', 'checked')
    await expect(telemetry).toContainText('controlled:true')
    await expect(telemetry).toContainText('changes:1')
    const checkedThumb = (await controlled.thumb.boundingBox())!
    expect(checkedThumb.x).toBeGreaterThan(uncheckedThumb.x)

    // Keyboard Space toggles while focused.
    await controlled.input.focus()
    await expect(controlled.input).toBeFocused()
    await page.keyboard.press('Space')
    await expect(controlled.input).not.toBeChecked()
    await expect(controlled.root).toHaveAttribute('data-state', 'unchecked')
    await expect(telemetry).toContainText('controlled:false')
    await expect(telemetry).toContainText('changes:2')

    await page.keyboard.press('Space')
    await expect(controlled.input).toBeChecked()
    await expect(telemetry).toContainText('controlled:true')
    await expect(telemetry).toContainText('changes:3')

    // External controlled prop change updates the rendered state.
    await stage.getByRole('button', { name: 'Flip controlled' }).click()
    await expect(controlled.input).not.toBeChecked()
    await expect(controlled.root).toHaveAttribute('data-state', 'unchecked')
    await expect(telemetry).toContainText('controlled:false')

    // Uncontrolled switch starts checked (`defaultChecked`) and toggles via label click and Space.
    await expect(uncontrolled.input).toBeChecked()
    await expect(uncontrolled.root).toHaveAttribute('data-state', 'checked')
    await uncontrolled.root.click()
    await expect(uncontrolled.input).not.toBeChecked()
    await expect(uncontrolled.root).toHaveAttribute('data-state', 'unchecked')
    await expect(telemetry).toContainText('uncontrolled:false')

    await uncontrolled.input.focus()
    await expect(uncontrolled.input).toBeFocused()
    await page.keyboard.press('Space')
    await expect(uncontrolled.input).toBeChecked()
    await expect(telemetry).toContainText('uncontrolled:true')

    // Disabled switch rejects label click, cannot receive focus, is skipped by Tab, and ignores Space.
    await expect(disabled.input).toBeDisabled()
    await expect(disabled.root).toHaveAttribute('data-disabled', '')
    await expect(disabled.input).not.toBeChecked()
    await disabled.root.click({ force: true })
    await expect(disabled.input).not.toBeChecked()
    await expect(telemetry).toContainText('disabled:0')

    await disabled.input.evaluate((el: HTMLInputElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(disabled.input).not.toBeFocused()
    await page.keyboard.press('Space')
    await expect(disabled.input).not.toBeChecked()
    await expect(telemetry).toContainText('disabled:0')

    await uncontrolled.input.focus()
    await page.keyboard.press('Tab')
    await expect(invalid.input).toBeFocused()

    // Invalid switch exposes `aria-invalid="true"` and `data-invalid`, and clears cleanly when valid.
    await expect(invalid.input).toHaveAttribute('aria-invalid', 'true')
    await expect(invalid.root).toHaveAttribute('data-invalid', '')
    await expect(invalid.control).toHaveAttribute('data-invalid', '')
    // Off and invalid, the thumb stands 3:1 on the soft error track in light and in dark.
    for (const scheme of ['light', 'dark'] as const) {
      await setBenchState(page, { scheme })
      const [thumb, track] = await invalid.control.evaluate((el) => [getComputedStyle(el.querySelector('[data-slot="switch-thumb"]')!).backgroundColor, getComputedStyle(el).backgroundColor])
      expect(await contrastOf(page, thumb!, track!)).toBeGreaterThanOrEqual(3)
    }
    await setBenchState(page, { scheme: 'light' })
    await invalid.root.click()
    await expect(invalid.input).toBeChecked()
    await expect(invalid.input).toHaveAttribute('aria-invalid', 'true')

    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect(invalid.input).not.toHaveAttribute('aria-invalid', 'true')
    await expect(invalid.root).not.toHaveAttribute('data-invalid', '')
    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect(invalid.input).toHaveAttribute('aria-invalid', 'true')

    // Custom `color` accents (`hue` and custom hex) paint distinct checked track fills from the theme accent.
    await expect(defaultAccent.root).not.toHaveAttribute('data-own-color', /.+/)
    await expect(redAccent.root).toHaveAttribute('data-own-color', 'hue')
    await expect(redAccent.root).toHaveAttribute('data-hue', 'red')
    await expect(tealAccent.root).toHaveAttribute('data-own-color', 'given')

    const defaultBg = await defaultAccent.control.evaluate((el) => getComputedStyle(el).backgroundColor)
    const redBg = await redAccent.control.evaluate((el) => getComputedStyle(el).backgroundColor)
    const tealBg = await tealAccent.control.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(redBg).not.toBe(defaultBg)
    expect(tealBg).not.toBe(defaultBg)
    expect(redBg).not.toBe(tealBg)

    await redAccent.root.click()
    await expect(redAccent.input).not.toBeChecked()
    await page.mouse.move(0, 0)
    const redOffBg = await redAccent.control.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(redOffBg).not.toBe(redBg)
    await redAccent.root.click()
    await expect(redAccent.input).toBeChecked()
    await page.mouse.move(0, 0)
    await expect(redAccent.control).toHaveCSS('background-color', redBg)
  })

  await test.step('the track answers the pointer and the press from its words too, and an invalid one stays in the colour of the error', async () => {
    const seen = (looks: { fill: string; shadow: string }) => ({ fill: looks.fill, shadow: looks.shadow })
    for (const [theme, scheme] of [['base', 'light'], ['lume', 'light'], ['kinetic', 'light'], ['kinetic', 'dark']] as const) {
      await setBenchState(page, { theme, scheme, motion: 'off' })
      for (const parts of [defaultAccent, invalid]) {
        for (let i = 0; i < 2; i++) {
          const on = await parts.input.isChecked()
          const looks = await pointerLooks(parts.root, { at: 'end', painted: parts.control })
          const name = `${theme} ${scheme} ${parts === invalid ? 'invalid' : 'plain'} ${on ? 'on' : 'off'}`
          expect(seen(looks.hover), `${name}: hover`).not.toEqual(seen(looks.rest))
          expect(seen(looks.press), `${name}: press`).not.toEqual(seen(looks.hover))
          if (parts === invalid && on) {
            for (const fill of [looks.rest.fill, looks.hover.fill, looks.press.fill]) {
              const [red, green, blue] = fill.match(/[\d.]+/g)!.map(Number)
              expect(red! - Math.max(green!, blue!), `${name}: ${fill} is red`).toBeGreaterThan(60)
            }
            const thumb = await parts.thumb.evaluate((el) => getComputedStyle(el).backgroundColor)
            expect(await contrastOf(page, thumb, looks.rest.fill), `${name}: the thumb reads`).toBeGreaterThanOrEqual(3)
          }
          await parts.root.click()
        }
      }
    }
    await setBenchState(page, { theme: 'base', scheme: 'light', motion: 'premium' })

    // The thumb travels with the check marks (`stamp`): in Minimal it is in its new place at once, as they are.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const travels = async () => {
      await page.mouse.move(0, 0)
      return defaultAccent.root.evaluate(async (el: HTMLElement) => {
        const moved: string[] = []
        const note = (event: Event) => {
          const { propertyName } = event as TransitionEvent
          if (['translate', 'transform'].includes(propertyName)) moved.push(propertyName)
        }
        el.addEventListener('transitionrun', note)
        el.click()
        await new Promise((resolve) => setTimeout(resolve, 250))
        el.removeEventListener('transitionrun', note)
        return moved.length
      })
    }
    for (const theme of ['base', 'lume']) {
      await setBenchState(page, { theme, motion: 'premium' })
      expect(await travels(), `${theme} Rich`).toBeGreaterThan(0)
      await setBenchState(page, { motion: 'quiet' })
      expect(await travels(), `${theme} Minimal`).toBe(0)
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await setBenchState(page, { theme: 'base', motion: 'premium' })
  })

  await test.step('bouncy and size="lg" are opt-in, respect motion="calm" and reducedMotion="reduce", and size="lg" renders larger dimensions', async () => {
    // Label-less switches strip dangling `aria-labelledby` so `aria-label` names them cleanly.
    await expect(bouncy.input).not.toHaveAttribute('aria-labelledby', /.+/)
    await expect(plain.input).not.toHaveAttribute('aria-labelledby', /.+/)

    // Under Playwright's default `reducedMotion: 'reduce'`, even `motion="premium"` keeps `data-bouncy` off.
    await expect(bouncy.root).toHaveAttribute('data-size', 'lg')
    await expect(bouncy.control).toHaveAttribute('data-size', 'lg')
    await expect(bouncy.root).not.toHaveAttribute('data-bouncy', '')
    await expect(bouncy.control).not.toHaveAttribute('data-bouncy', '')
    await expect(bouncy.thumb).not.toHaveAttribute('data-bouncy', '')
    await expect(plain.root).not.toHaveAttribute('data-bouncy', '')
    await expect(plain.root).not.toHaveAttribute('data-size', /.+/)

    // Allowing motion under `motion="premium"` activates `data-bouncy` only on the opt-in switch.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(bouncy.root).toHaveAttribute('data-bouncy', '')
    await expect(bouncy.control).toHaveAttribute('data-bouncy', '')
    await expect(bouncy.thumb).toHaveAttribute('data-bouncy', '')
    await expect(bouncy.thumb).toHaveAttribute('data-moving', 'true')
    await expect(plain.root).not.toHaveAttribute('data-bouncy', '')
    await expect(plain.control).not.toHaveAttribute('data-bouncy', '')
    await expect(plain.thumb).not.toHaveAttribute('data-bouncy', '')

    // Switching to `motion="calm"` turns `data-bouncy` off automatically.
    await setBenchState(page, { motion: 'calm' })
    await expect(bouncy.root).not.toHaveAttribute('data-bouncy', '')
    await expect(bouncy.control).not.toHaveAttribute('data-bouncy', '')
    await expect(bouncy.thumb).not.toHaveAttribute('data-bouncy', '')
    await expect(plain.root).not.toHaveAttribute('data-bouncy', '')

    // Restoring `motion="premium"` re-enables `data-bouncy`, and `reducedMotion: 'reduce'` turns it off again.
    await setBenchState(page, { motion: 'premium' })
    await expect(bouncy.root).toHaveAttribute('data-bouncy', '')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(bouncy.root).not.toHaveAttribute('data-bouncy', '')
    await expect(plain.root).not.toHaveAttribute('data-bouncy', '')

    // `size="lg"` has measurably larger computed control height and width than default `Switch`.
    const lgDims = await bouncy.control.evaluate((el) => {
      const style = getComputedStyle(el)
      return { width: parseFloat(style.width), height: parseFloat(style.height) }
    })
    const defaultDims = await plain.control.evaluate((el) => {
      const style = getComputedStyle(el)
      return { width: parseFloat(style.width), height: parseFloat(style.height) }
    })
    expect(lgDims.width).toBeGreaterThan(defaultDims.width)
    expect(lgDims.height).toBeGreaterThan(defaultDims.height)

    const lgBox = (await bouncy.control.boundingBox())!
    const defaultBox = (await plain.control.boundingBox())!
    expect(lgBox.width).toBeGreaterThan(defaultBox.width)
    expect(lgBox.height).toBeGreaterThan(defaultBox.height)

    // Under Rich motion (`no-preference`), plain Switch glides without bounce while `Switch bouncy` settles
    // with a single bounded overshoot strictly inside the track border and zero backward jump on release.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    try {
      await plain.control.scrollIntoViewIfNeeded()
      const plainBox = (await plain.control.boundingBox())!
      await page.mouse.move(plainBox.x + plainBox.width / 2, plainBox.y + plainBox.height / 2)
      await plain.root.evaluate((el) => {
        const xs: number[] = []
        let active = true
        ;(window as unknown as { __stopPlainSw?: () => number[] }).__stopPlainSw = () => ((active = false), xs)
        const tick = () => {
          const th = el.querySelector('[data-slot="switch-thumb"]')
          const ct = el.querySelector('[data-slot="switch-control"]')
          if (th && ct) xs.push(th.getBoundingClientRect().left - ct.getBoundingClientRect().left)
          if (active) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      })
      await page.mouse.down()
      await page.waitForTimeout(80)
      await page.mouse.up()
      await page.waitForTimeout(380)
      const plainXs = await page.evaluate(() => (window as unknown as { __stopPlainSw: () => number[] }).__stopPlainSw())
      const plainEnd = plainXs[plainXs.length - 1]!
      expect(Math.max(...plainXs), 'Plain Switch must not overshoot when turned on').toBeLessThanOrEqual(plainEnd + 0.25)
      await plain.root.click()
      await expect(plain.input).not.toBeChecked()

      await bouncy.control.scrollIntoViewIfNeeded()
      const runBouncyToggle = async () => {
        const bBox = (await bouncy.control.boundingBox())!
        await page.mouse.move(bBox.x + bBox.width / 2, bBox.y + bBox.height / 2)
        await bouncy.root.evaluate((el) => {
          const samples: { relX: number; rightGap: number }[] = []
          let active = true
          ;(window as unknown as { __stopBouncySw?: () => { relX: number; rightGap: number }[] }).__stopBouncySw = () => ((active = false), samples)
          const tick = () => {
            const th = el.querySelector('[data-slot="switch-thumb"]')
            const ct = el.querySelector('[data-slot="switch-control"]')
            if (th && ct) {
              const tr = th.getBoundingClientRect()
              const cr = ct.getBoundingClientRect()
              samples.push({ relX: tr.left - cr.left, rightGap: cr.right - tr.right })
            }
            if (active) requestAnimationFrame(tick)
          }
          requestAnimationFrame(tick)
        })
        await page.mouse.down()
        await page.waitForTimeout(80)
        await page.mouse.up()
        await page.waitForTimeout(420)
        return page.evaluate(() => (window as unknown as { __stopBouncySw: () => { relX: number; rightGap: number }[] }).__stopBouncySw())
      }

      // Turn bouncy ON: single bounded overshoot on right, never escaping right border, monotonic before peak.
      const onSamples = await runBouncyToggle()
      await expect(bouncy.input).toBeChecked()
      await expect(telemetry).toContainText('bouncy:true')
      expect(Math.min(...onSamples.map((s) => s.rightGap)), 'Bouncy thumb must stay inside right track edge').toBeGreaterThanOrEqual(0.25)
      expect(Math.max(...onSamples.map((s) => s.relX)), 'Bouncy thumb must visibly overshoot resting position').toBeGreaterThan(26.5)

      // Turn bouncy OFF: zero backward rightward jump on release, single bounded overshoot on left strictly inside left track edge (`relX >= 0.25`).
      const offSamples = await runBouncyToggle()
      await expect(bouncy.input).not.toBeChecked()
      expect(Math.min(...offSamples.map((s) => s.relX)), 'Bouncy thumb must stay inside left track edge').toBeGreaterThanOrEqual(0.25)
      expect(Math.min(...offSamples.map((s) => s.relX)), 'Bouncy thumb must visibly overshoot resting 2px inset').toBeLessThan(1.5)
      let offReversals = 0
      let offDir = 0
      let offAnchor = offSamples[0]!.relX
      for (const s of offSamples) {
        const diff = s.relX - offAnchor
        if (Math.abs(diff) >= 0.35) {
          const d = Math.sign(diff)
          if (offDir !== 0 && d !== offDir) offReversals += 1
          offDir = d
          offAnchor = s.relX
        } else if ((offDir > 0 && s.relX > offAnchor) || (offDir < 0 && s.relX < offAnchor)) {
          offAnchor = s.relX
        }
      }
      expect(offReversals, 'Bouncy thumb must not triple-reverse on release').toBe(1)

      // Restore bouncy ON so telemetry matches downstream steps (`bouncy:true`).
      await bouncy.root.click()
      await expect(bouncy.input).toBeChecked()
      await expect(telemetry).toContainText('bouncy:true')
    } finally {
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
  })

  await test.step('toggling emits bridge commit (tone="toggle") and schedules real Web Audio synthesis without WAV fetches', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await clearInteractionEvents(page)
    await resetAudioSpy(page)
    await page.waitForTimeout(45)

    // Pointer/label toggle emits toggle commit and schedules procedural Web Audio nodes.
    await controlled.root.click()
    await expect(controlled.input).toBeChecked()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)
    const clickEvents = await getInteractionEvents(page)
    expect(
      clickEvents.some((e) => e.kind === 'commit' && e.tone === 'toggle' && e.label === 'Automatic backups'),
    ).toBe(true)

    // Keyboard Space toggle after cooldown also emits toggle commit (`source: 'keyboard'`) and synthesizes audio.
    const beforeSpace = (await getAudioSpy(page)).oscillatorsStarted
    await clearInteractionEvents(page)
    await page.waitForTimeout(45)
    await controlled.input.focus()
    await page.keyboard.press('Space')
    await expect(controlled.input).not.toBeChecked()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(beforeSpace)
    const keyEvents = await getInteractionEvents(page)
    expect(
      keyEvents.some(
        (e) => e.kind === 'commit' && e.tone === 'toggle' && e.source === 'keyboard' && e.label === 'Automatic backups',
      ),
    ).toBe(true)

    // Programmatic `checked` prop change must not emit a toggle bridge event.
    await clearInteractionEvents(page)
    await page.waitForTimeout(45)
    await stage.getByRole('button', { name: 'Flip controlled' }).click()
    await expect(controlled.input).toBeChecked()
    await waitFrames(page, 2)
    const propEvents = await getInteractionEvents(page)
    expect(propEvents.filter((e) => e.tone === 'toggle')).toEqual([])

    expect(audioRequests).toEqual([])
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  await test.step('flat and shaded tactile tracks keep the thumb inside and show keyboard focus at both ends', async () => {
    const { control, thumb, input } = plain
    const ring = () => control.evaluate((el) => {
      const style = getComputedStyle(el)
      return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineOffset}`
    })
    for (const theme of ['kinetic', 'lume']) {
      const flat = theme === 'lume'
      await setBenchState(page, { theme, dir: 'ltr' })
      await expect(control).toHaveCSS('width', flat ? '51px' : '46px')
      await expect(control).toHaveCSS('height', flat ? '31px' : '28px')
      await expect(thumb).toHaveCSS('width', flat ? '27px' : '22px')
      expect(await control.evaluate(el => getComputedStyle(el).backgroundImage === 'none')).toBe(flat)
      if (!flat) {
        // On, the recessed track keeps an edge 3:1 on the page even where the primary is a light colour (Kinetic's amber).
        const wasChecked = await input.isChecked()
        if (!wasChecked) await control.click()
        await page.mouse.move(0, 0)
        await input.blur()
        const edge = await control.evaluate((el) => {
          let ground = 'rgb(255, 255, 255)'
          for (let node = el.parentElement; node; node = node.parentElement) {
            const color = getComputedStyle(node).backgroundColor
            if (!/(?:, 0\)|\/ 0\)|transparent)$/.test(color)) { ground = color; break }
          }
          return { color: getComputedStyle(el).outlineColor, style: getComputedStyle(el).outlineStyle, ground }
        })
        expect(edge.style).toBe('solid')
        expect(await contrastOf(page, edge.color, edge.ground)).toBeGreaterThanOrEqual(3)
        if (!wasChecked) await control.click()
      }

      // Enter by keyboard even after the pointer checks on the previous theme.
      await bouncy.input.focus()
      await page.keyboard.press('Tab')
      await expect(input).toBeFocused()
      for (let i = 0; i < 2; i++) {
        await page.keyboard.press('Space')
        await expect(control).toHaveAttribute('data-focus-visible', '')
        await expect.poll(ring).toBe('solid 2px 2px')
      }
      await input.blur()

      for (const dir of ['ltr', 'rtl'] as const) {
        await setBenchState(page, { dir })
        for (let i = 0; i < 2; i++) {
          const checked = await input.isChecked()
          const right = checked === (dir === 'ltr')
          await control.hover()
          const track = (await control.boundingBox())!
          const inset = (box: typeof track) => right ? track.x + track.width - box.x - box.width : box.x - track.x
          const rest = (await thumb.boundingBox())!
          expect(inset(rest)).toBeCloseTo((track.height - rest.height) / 2)
          await page.mouse.down()
          const pressed = (await thumb.boundingBox())!
          await page.mouse.up()
          expect(pressed.width).toBeGreaterThan(rest.width)
          expect(inset(pressed)).toBeCloseTo(inset(rest))
          await expect(input).toBeChecked({ checked: !checked })
        }
      }
    }
    await setBenchState(page, { theme: 'base', dir: 'ltr' })
  })

  await test.step('resizing viewport and container widths wraps long label cleanly without overflow in light, dark and RTL', async () => {
    for (const width of [640, 320, 220]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      if (width === 220) {
        const stageBox = (await stage.boundingBox())!
        const labelBox = (await longSwitch.label.boundingBox())!
        expect(labelBox.height).toBeGreaterThan(24)
        expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)
      }
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [640, 320, 220],
      preserveState: async () => {
        await expect(controlled.input).toBeChecked()
      },
    })
  })

  expect(audioRequests).toEqual([])
  assertNoErrors()
})

test.describe('Switch on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap toggle, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'switch')
    const controlled = switchParts(stage, 'Automatic backups')
    const bouncy = switchParts(stage, 'Living room')
    const longSwitch = switchParts(stage, /Automatically synchronize offline field recordings/)

    await expect(controlled.input).not.toBeChecked()
    await controlled.root.tap()
    await expect(controlled.input).toBeChecked()
    await expect(stage.getByTestId('switch-telemetry')).toContainText('controlled:true')

    await bouncy.root.tap()
    await expect(bouncy.input).toBeChecked()
    await expect(stage.getByTestId('switch-telemetry')).toContainText('bouncy:true')

    await expect(longSwitch.input).toBeChecked()
    await longSwitch.root.tap()
    await expect(longSwitch.input).not.toBeChecked()

    await expectNoHorizontalOverflow(stage)
    await expectSwitchTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectSwitchTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { theme: 'lume' })
    await expectSwitchTouchTargets(stage)
    await bouncy.control.tap()
    await expect(bouncy.input).not.toBeChecked()
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
