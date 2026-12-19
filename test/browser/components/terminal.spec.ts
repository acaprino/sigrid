// Per-component Playwright E2E suite for `Terminal` & `OverviewStrip` (@acaprino/sigrid/terminal),
// plus `MotionText`, `DotMatrix`, `Milestone`, `MaterialSurface`, `VoiceOrb` and `FrameSurface`
// (@acaprino/sigrid/primitives): xterm mount/write/onData/appKeys/resize/theme sync, reduced-motion
// vs animated displays without looping, contrast across light/dark, pointer/keyboard frame telemetry,
// responsive sweep across [720, 360, 240], RTL, and mobile touch targets.
import { expect, test, type Locator, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

const MOD = process.platform === 'darwin' ? 'Meta' : 'Control'

type WebGLDrawSpy = {
  draws: number
}

/** Observes real `WebGL2RenderingContext.prototype.drawArrays` calls without mocking WebGL away. */
async function installWebGLDrawSpy(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const spy: WebGLDrawSpy = { draws: 0 }
    ;(window as unknown as { __sigridWebGLSpy?: WebGLDrawSpy }).__sigridWebGLSpy = spy
    const proto = typeof WebGL2RenderingContext === 'function' ? WebGL2RenderingContext.prototype : null
    if (proto && typeof proto.drawArrays === 'function') {
      const orig = proto.drawArrays
      proto.drawArrays = function (this: WebGL2RenderingContext, ...args: Parameters<WebGL2RenderingContext['drawArrays']>) {
        spy.draws += 1
        return orig.apply(this, args)
      }
    }
  })
}

async function getWebGLDraws(page: Page): Promise<number> {
  return page.evaluate(() => {
    const spy = (window as unknown as { __sigridWebGLSpy?: WebGLDrawSpy }).__sigridWebGLSpy
    return spy?.draws ?? 0
  })
}

async function resetWebGLDraws(page: Page): Promise<void> {
  await page.evaluate(() => {
    const spy = (window as unknown as { __sigridWebGLSpy?: WebGLDrawSpy }).__sigridWebGLSpy
    if (spy) spy.draws = 0
  })
}

/** Extracts an integer `<key>:<value>` metric from the bench telemetry readout. */
async function readMetric(telemetry: Locator, key: string): Promise<number> {
  const text = (await telemetry.textContent()) ?? ''
  const match = new RegExp(`\\b${key}:(-?\\d+)`).exec(text)
  if (!match?.[1]) throw new Error(`Missing telemetry metric "${key}" in "${text}"`)
  return Number(match[1])
}

/** Parses the X scale component from a `matrix(sx, ...)` transform on `VoiceOrb`'s level sphere. */
async function readOrbScale(orbLevel: Locator): Promise<number> {
  return orbLevel.evaluate((el) => {
    const tf = getComputedStyle(el).transform
    if (!tf || tf === 'none') return 1
    const match = /^matrix\(([^,]+),/.exec(tf)
    return match?.[1] ? parseFloat(match[1]) : 1
  })
}

test('Terminal, OverviewStrip, motion displays, MaterialSurface, VoiceOrb and FrameSurface behavior, resizing and adaptivity', async ({ page }) => {
  await installWebGLDrawSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'terminal', { motion: 'premium' })
  const telemetry = stage.getByTestId('terminal-telemetry')

  const terminalSection = stage.getByTestId('terminal-section')
  const motionSection = stage.getByTestId('motion-display-section')
  const surfacesSection = stage.getByTestId('surfaces-section')
  const frameSection = stage.getByTestId('frame-surface-section')

  // Strictly one h1 per view.
  await expect(stage.locator('h1')).toHaveCount(1)

  const terminalRoot = terminalSection.locator('[data-slot="terminal"]')
  const xtermScreen = terminalRoot.locator('.xterm-screen')
  const xtermRows = terminalRoot.locator('.xterm-rows')
  const xtermTextarea = terminalRoot.locator('textarea.xterm-helper-textarea')
  const lookReadout = terminalSection.getByTestId('terminal-look-readout')
  const overview = terminalSection.locator('[data-slot="overview-strip"]')

  await test.step('Terminal mounts xterm cleanly, renders write(), receives onData, enforces appKeys passthrough vs isolation, toggles readOnly and syncs terminalLook', async () => {
    await expect(telemetry).toContainText('termReady:true')
    await expect.poll(() => readMetric(telemetry, 'termWrites')).toBeGreaterThanOrEqual(1)
    await expect.poll(() => readMetric(telemetry, 'termCols')).toBeGreaterThan(0)
    await expect.poll(() => readMetric(telemetry, 'termRows')).toBeGreaterThan(0)
    await expect.poll(() => readMetric(telemetry, 'termLines')).toBeGreaterThanOrEqual(50)

    await expect(terminalRoot.locator('.xterm')).toBeVisible()
    await expect(xtermScreen).toBeVisible()
    await expect(xtermTextarea).toHaveAttribute('aria-label', 'Workspace shell')
    await expect(xtermRows).toContainText('sigrid$ ready')
    const accessibleRows = terminalRoot.locator('.xterm-accessibility-tree [role="listitem"]')
    await expect(accessibleRows).toHaveCount(await readMetric(telemetry, 'termRows'))
    await expect(terminalRoot.locator('.xterm-accessibility-tree')).toContainText('sigrid$ ready')

    // Imperative `ref.write(...)` renders visible text and fires its completion callback.
    const writesBefore = await readMetric(telemetry, 'termWrites')
    await terminalSection.getByRole('button', { name: 'Write line', exact: true }).click()
    await expect.poll(() => readMetric(telemetry, 'termWrites')).toBeGreaterThan(writesBefore)
    await expect(xtermRows).toContainText('probe-output-1')
    await expect(terminalRoot.locator('.xterm-accessibility-tree')).toContainText('probe-output-1')

    // Clicking the terminal focuses xterm's helper textarea and routes real keyboard input to `onData`.
    await xtermScreen.click()
    await expect(xtermTextarea).toBeFocused()
    await page.keyboard.type('status')
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('lastCmd:status')
    await expect(xtermRows).toContainText('echo: status')

    // `appKeys` lets Ctrl/Cmd+Shift+K pass through to `CommandsProvider` without leaking into `onData`,
    // while undeclared shortcut Ctrl/Cmd+Shift+J stays isolated inside the terminal.
    await expect(xtermTextarea).toBeFocused()
    const dataBeforeAppKey = await readMetric(telemetry, 'termDataCount')
    await page.keyboard.press(`${MOD}+Shift+K`)
    await expect(telemetry).toContainText('appKeyHits:1')
    expect(await readMetric(telemetry, 'termDataCount')).toBe(dataBeforeAppKey)

    await page.keyboard.press(`${MOD}+Shift+J`)
    await waitFrames(page, 2)
    await expect(telemetry).toContainText('blockedKeyHits:0')

    // Regular typing continues reaching `onData` cleanly after shortcut checks.
    await page.keyboard.type('ok')
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('lastCmd:ok')
    await expect(xtermRows).toContainText('echo: ok')

    // Read-only mode sets `data-readonly` and prevents stdin from reaching `onData`.
    const readOnlyBtn = terminalSection.getByRole('button', { name: 'Read only', exact: true })
    await readOnlyBtn.click()
    await expect(readOnlyBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(terminalRoot).toHaveAttribute('data-readonly', '')
    const dataBeforeRo = await readMetric(telemetry, 'termDataCount')
    await xtermTextarea.focus()
    await page.keyboard.type('ignored')
    await waitFrames(page, 2)
    expect(await readMetric(telemetry, 'termDataCount')).toBe(dataBeforeRo)

    await readOnlyBtn.click()
    await expect(readOnlyBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(terminalRoot).not.toHaveAttribute('data-readonly', /.*/)

    // Light <-> dark scheme sync updates `terminalLook`, `[data-slot="terminal"]` ground, and xterm foreground ink.
    await expect(lookReadout).toHaveAttribute('data-look-scheme', 'light')
    const lightBg = await terminalRoot.evaluate((el) => getComputedStyle(el).backgroundColor)
    const lightFg = await xtermRows.evaluate((el) => getComputedStyle(el).color)
    const lightLookBg = await lookReadout.getAttribute('data-look-bg')

    await setBenchState(page, { scheme: 'dark' })
    await expect(lookReadout).toHaveAttribute('data-look-scheme', 'dark')
    await expect(lookReadout).not.toHaveAttribute('data-look-bg', lightLookBg ?? '')
    await expect
      .poll(() => terminalRoot.evaluate((el) => getComputedStyle(el).backgroundColor))
      .not.toBe(lightBg)
    await expect
      .poll(() => xtermRows.evaluate((el) => getComputedStyle(el).color))
      .not.toBe(lightFg)

    await setBenchState(page, { scheme: 'light' })
    await expect(lookReadout).toHaveAttribute('data-look-scheme', 'light')
    await expect
      .poll(() => terminalRoot.evaluate((el) => getComputedStyle(el).backgroundColor))
      .toBe(lightBg)
    await expect
      .poll(() => xtermRows.evaluate((el) => getComputedStyle(el).color))
      .toBe(lightFg)
  })

  await test.step('OverviewStrip renders linked buffer overview with marks & archive and seeks via keyboard and pointer', async () => {
    const termId = await terminalRoot.getAttribute('id')
    expect(termId).toBeTruthy()
    await expect(overview).toBeVisible()
    await expect(overview).toHaveAttribute('role', 'scrollbar')
    await expect(overview).toHaveAttribute('aria-controls', termId!)
    await expect(overview).toHaveAttribute('aria-orientation', 'vertical')
    await expect(overview).toHaveAttribute('aria-label', 'Terminal buffer overview')
    await expect(overview).toHaveAttribute('aria-valuemin', '0')
    const maxLine = Number(await overview.getAttribute('aria-valuemax'))
    expect(maxLine).toBeGreaterThan(0)
    await expect(overview.locator('[data-slot="overview-frame"]')).toBeVisible()
    await expect(overview.locator('[data-slot="overview-archive"]')).toBeVisible()

    // Keyboard Home seeks to line 0, revealing the top boot line in xterm; ArrowDown, PageDown and End navigate cleanly.
    await overview.focus()
    await expect(overview).toBeFocused()
    await page.keyboard.press('Home')
    await expect(overview).toHaveAttribute('aria-valuenow', '0')
    await expect(telemetry).toContainText('lastSeek:0')
    await expect(xtermRows).toContainText('BOOT: Sigrid terminal ready')

    await page.keyboard.press('ArrowDown')
    await expect(overview).toHaveAttribute('aria-valuenow', '1')

    await page.keyboard.press('PageDown')
    await expect.poll(async () => Number(await overview.getAttribute('aria-valuenow'))).toBeGreaterThan(1)

    await page.keyboard.press('End')
    await expect(overview).toHaveAttribute('aria-valuenow', String(maxLine))
    await expect(xtermRows).toContainText('echo: ok')

    // Pointer click in archive band fires `onArchiveSeek`; click in live band fires `onSeek`.
    await overview.click({ position: { x: 8, y: 10 } })
    await expect.poll(() => readMetric(telemetry, 'archiveSeeks')).toBeGreaterThanOrEqual(1)

    const seeksBeforeClick = await readMetric(telemetry, 'overviewSeeks')
    await overview.click({ position: { x: 8, y: 80 } })
    await expect.poll(() => readMetric(telemetry, 'overviewSeeks')).toBeGreaterThan(seeksBeforeClick)

    // Return to bottom so latest terminal lines remain in view.
    await overview.focus()
    await page.keyboard.press('End')
    await expect(overview).toHaveAttribute('aria-valuenow', String(maxLine))
  })

  await test.step('MotionText, DotMatrix and Milestone update cleanly under reducedMotion="reduce" and "no-preference" without looping', async () => {
    const wordText = motionSection.getByTestId('motion-text-word').locator('[data-slot="motion-text"]')
    const morphText = motionSection.getByTestId('motion-text-morph').locator('[data-slot="motion-text"]')
    const dotMatrix = motionSection.locator('[data-slot="dot-matrix"]')
    const milestoneRoot = motionSection.locator('[data-slot="milestone"]')
    const milestoneParticles = milestoneRoot.locator('> span[aria-hidden="true"]')

    // 1. Under Playwright's default `reducedMotion: 'reduce'`: static immediate updates, zero particles/animations.
    await expect(wordText).toHaveText('Build queued')
    await expect(wordText).not.toHaveAttribute('data-motion-kind', /.+/)
    await expect(morphText).toHaveText('Continue')
    await expect(morphText).not.toHaveAttribute('data-motion-kind', /.+/)

    await motionSection.getByRole('button', { name: 'Cycle status', exact: true }).click()
    await expect(wordText).toHaveText('Tests running')
    await expect(wordText).not.toHaveAttribute('data-motion-kind', /.+/)
    await expect(morphText).toHaveText('Confirm')
    await expect(morphText).not.toHaveAttribute('data-motion-kind', /.+/)

    await expect(dotMatrix).toHaveAttribute('role', 'img')
    await expect(dotMatrix).toHaveAttribute('aria-label', 'Signal matrix: idle')
    await expect(dotMatrix.locator('circle')).toHaveCount(60)
    const idleActive = await dotMatrix.locator('circle[opacity="1"]').count()
    expect(idleActive).toBeGreaterThan(0)
    expect(await dotMatrix.locator('circle').first().evaluate((el) => (el as SVGElement).style.transition)).toBe('')

    await motionSection.getByRole('button', { name: 'Cycle matrix', exact: true }).click()
    await expect(dotMatrix).toHaveAttribute('aria-label', 'Signal matrix: wave')
    const waveActive = await dotMatrix.locator('circle[opacity="1"]').count()
    expect(waveActive).toBeGreaterThan(idleActive)

    await expect(milestoneParticles).toHaveCount(0)
    await motionSection.getByRole('button', { name: 'Complete milestone', exact: true }).click()
    await expect(motionSection.getByTestId('milestone-badge')).toHaveText('Completed #1')
    await expect(motionSection.getByTestId('milestone-label')).toHaveText('1 milestone completed')
    await expect(milestoneParticles).toHaveCount(0)
    const reducedAnims = await milestoneRoot.evaluate((el) => el.getAnimations({ subtree: true }).length)
    expect(reducedAnims).toBe(0)

    // 2. Under `reducedMotion: 'no-preference'` with `motion: 'premium'`: MotionText mounts animated views,
    // DotMatrix enables radius transitions, and Milestone fires a finite one-shot burst without looping.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(wordText).toHaveAttribute('data-motion-kind', 'word')
    await expect(wordText.locator('.sr-only')).toHaveText('Tests running')
    await expect(morphText).toHaveAttribute('data-motion-kind', 'morph')
    await expect(morphText.locator('.sr-only')).toHaveText('Confirm')

    await motionSection.getByRole('button', { name: 'Cycle status', exact: true }).click()
    await expect(wordText.locator('.sr-only')).toHaveText('Release ready')
    await expect(morphText.locator('.sr-only')).toHaveText('Publish')

    await expect
      .poll(() => dotMatrix.locator('circle').first().evaluate((el) => (el as SVGElement).style.transition))
      .toContain('r ')
    await motionSection.getByRole('button', { name: 'Cycle matrix', exact: true }).click()
    await expect(dotMatrix).toHaveAttribute('aria-label', 'Signal matrix: peak')
    const peakActive = await dotMatrix.locator('circle[opacity="1"]').count()
    expect(peakActive).toBeGreaterThan(waveActive)

    // Milestone mounts 16 hidden particles at rest (0 animations before trigger changes).
    await expect(milestoneParticles).toHaveCount(1)
    await expect(milestoneParticles.locator('> span')).toHaveCount(16)
    expect(await milestoneRoot.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)

    await motionSection.getByRole('button', { name: 'Complete milestone', exact: true }).click()
    const burst = await milestoneRoot.evaluate((el) =>
      el.getAnimations({ subtree: true }).map((anim) => ({
        playState: anim.playState,
        iterations: anim.effect?.getTiming().iterations ?? 0,
      })),
    )
    await expect(motionSection.getByTestId('milestone-badge')).toHaveText('Completed #2')
    await expect(motionSection.getByTestId('milestone-label')).toHaveText('2 milestones completed')
    expect(burst.length).toBeGreaterThan(0)
    expect(burst.every((anim) => anim.iterations === 1)).toBe(true)

    // One-shot burst finishes cleanly and never restarts.
    await expect
      .poll(() => milestoneRoot.evaluate((el) => el.getAnimations({ subtree: true }).length), { timeout: 2500 })
      .toBe(0)
    await waitFrames(page, 6)
    expect(await milestoneRoot.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)

    // Restoring `reducedMotion: 'reduce'` collapses back to static displays immediately.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(wordText).not.toHaveAttribute('data-motion-kind', /.+/)
    await expect(wordText).toHaveText('Release ready')
    await expect(morphText).not.toHaveAttribute('data-motion-kind', /.+/)
    await expect(morphText).toHaveText('Publish')
    await expect(milestoneParticles).toHaveCount(0)
  })

  await test.step('MaterialSurface renders textures with accessible light/dark contrast and stops animation under reducedMotion, while VoiceOrb cycles all 4 states', async () => {
    const surface = surfacesSection.locator('[data-slot="material-surface"]')
    const cycleTexBtn = surfacesSection.getByRole('button', { name: 'Cycle texture', exact: true })
    const stepSilkBtn = surfacesSection.getByRole('button', { name: 'Step silk', exact: true })
    const liveValues = surfacesSection.getByRole('button', { name: 'Live values', exact: true })

    await expect(surface).toHaveAttribute('data-texture', 'mesh')
    await expect(surface).toContainText('Surface backdrop: mesh')

    // Verify clean contrast audit in both light and dark on default `mesh`.
    await expectCleanAudit(page)
    await setBenchState(page, { scheme: 'dark' })
    await expectCleanAudit(page)
    await setBenchState(page, { scheme: 'light' })

    // Cycle through `paper` -> `silk` (with silk phase step) -> `fibra` -> `node-pulse` -> `ember-glow` -> `mesh` -> ... -> `fibra`.
    await cycleTexBtn.click()
    await expect(surface).toHaveAttribute('data-texture', 'paper')

    await cycleTexBtn.click()
    await expect(surface).toHaveAttribute('data-texture', 'silk')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await liveValues.click()
    await expect(liveValues).toHaveAttribute('aria-pressed', 'false')
    await waitFrames(page, 3)
    await resetWebGLDraws(page)
    await stepSilkBtn.click()
    await expect(telemetry).toContainText('silkLevel:0.55')
    if (await surface.locator('canvas[data-live]').count()) {
      await waitFrames(page, 6)
      expect(await getWebGLDraws(page)).toBe(1)
    }

    await cycleTexBtn.click()
    await expect(surface).toHaveAttribute('data-texture', 'fibra')
    await expect(surface).toContainText('Surface backdrop: fibra')

    // The disabled live movement freezes time-based shaders even while the master switch is on.
    await surface.scrollIntoViewIfNeeded()
    await waitFrames(page, 3)
    const fibraCanvas = surface.locator('canvas')
    await expect(fibraCanvas).toHaveCount(1)
    const isWebGL2Live = await fibraCanvas.evaluate((el) => el.hasAttribute('data-live'))
    await resetWebGLDraws(page)
    await waitFrames(page, 8)
    expect(await getWebGLDraws(page)).toBe(0)
    await liveValues.click()
    await expect(liveValues).toHaveAttribute('aria-pressed', 'true')
    if (isWebGL2Live) {
      await waitFrames(page, 3)
      await resetWebGLDraws(page)
      await expect.poll(() => getWebGLDraws(page), { timeout: 2000 }).toBeGreaterThan(0)
    }

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitFrames(page, 3)
    await resetWebGLDraws(page)
    await page.waitForTimeout(160)
    expect(await getWebGLDraws(page)).toBe(0)

    // Light and dark contrast checks on `fibra` too.
    await expectCleanAudit(page)
    await setBenchState(page, { scheme: 'dark' })
    await expectCleanAudit(page)
    await setBenchState(page, { scheme: 'light' })

    // Verify `node-pulse` and `ember-glow` render cleanly with readable Card content, then return to `mesh`.
    await cycleTexBtn.click()
    await expect(surface).toHaveAttribute('data-texture', 'node-pulse')
    await expect(surface).toContainText('Surface backdrop: node-pulse')

    await cycleTexBtn.click()
    await expect(surface).toHaveAttribute('data-texture', 'ember-glow')
    await expect(surface).toContainText('Surface backdrop: ember-glow')

    await cycleTexBtn.click()
    await expect(surface).toHaveAttribute('data-texture', 'mesh')

    // VoiceOrb cycles through `Idle` -> `Listening` -> `Thinking` -> `Speaking` with accessible meter + status + scale.
    const voiceHost = surfacesSection.getByTestId('voice-orb-host')
    const voiceOrb = voiceHost.locator('[data-slot="voice-orb"]')
    const voiceMeter = voiceOrb.getByRole('meter')
    const voiceStatus = voiceOrb.getByRole('status')
    const voiceLevel = voiceOrb.locator('[data-slot="voice-orb-level"]')
    const cycleVoiceBtn = voiceHost.getByRole('button', { name: 'Cycle voice state', exact: true })

    const expectedStates = [
      { label: 'Idle', value: '0', id: 'idle' },
      { label: 'Listening', value: '45', id: 'listening' },
      { label: 'Thinking', value: '65', id: 'thinking' },
      { label: 'Speaking', value: '92', id: 'speaking' },
    ] as const

    const scales: number[] = []
    for (let idx = 0; idx < expectedStates.length; idx += 1) {
      const state = expectedStates[idx]!
      if (idx > 0) await cycleVoiceBtn.click()
      await expect(voiceMeter).toHaveAttribute('aria-label', state.label)
      await expect(voiceMeter).toHaveAttribute('aria-valuemin', '0')
      await expect(voiceMeter).toHaveAttribute('aria-valuemax', '100')
      await expect(voiceMeter).toHaveAttribute('aria-valuenow', state.value)
      await expect(voiceStatus).toHaveText(state.label)
      await expect(telemetry).toContainText(`voiceState:${state.id}`)
      scales.push(await readOrbScale(voiceLevel))
    }
    expect(scales[0]!).toBeLessThan(scales[1]!)
    expect(scales[1]!).toBeLessThan(scales[2]!)
    expect(scales[2]!).toBeLessThan(scales[3]!)

    // VoiceOrb respects reduced motion for its transform transition.
    expect(await voiceLevel.evaluate((el) => (el as HTMLElement).style.transition)).toBe('')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect
      .poll(() => voiceLevel.evaluate((el) => (el as HTMLElement).style.transition))
      .toContain('transform')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect
      .poll(() => voiceLevel.evaluate((el) => (el as HTMLElement).style.transition))
      .toBe('')
  })

  await test.step('FrameSurface renders bitmap, fires pointer/wheel/keyboard telemetry, honors appKeys, and toggles fit/clear', async () => {
    const frameCanvas = frameSection.getByRole('application', { name: 'Live frame canvas', exact: true })
    await expect(frameCanvas).toBeVisible()
    await expect.poll(() => readMetric(telemetry, 'frameW')).toBeGreaterThan(0)
    await expect.poll(() => readMetric(telemetry, 'frameH')).toBeGreaterThan(0)
    await expect.poll(() => readMetric(telemetry, 'frameDraws')).toBeGreaterThanOrEqual(1)

    // Pointer click focuses the canvas and emits both CSS-box and bitmap-frame coordinates.
    await frameCanvas.scrollIntoViewIfNeeded()
    await frameCanvas.click()
    await expect(frameCanvas).toBeFocused()
    await expect.poll(() => readMetric(telemetry, 'framePointers')).toBeGreaterThanOrEqual(2)
    await expect(telemetry).toContainText(/lastPointer:down@\d+,\d+ frameHit:\d+,\d+/)

    // Keyboard events fire `onKey`, while declared `appKeys` (`Ctrl/Cmd+Shift+K`) passes to `CommandsProvider`.
    await page.keyboard.press('ArrowRight')
    await expect(telemetry).toContainText('lastFrameKey:ArrowRight')
    await page.keyboard.press('a')
    await expect(telemetry).toContainText('lastFrameKey:a')
    await expect.poll(() => readMetric(telemetry, 'frameKeys')).toBeGreaterThanOrEqual(2)

    const frameKeysBeforeApp = await readMetric(telemetry, 'frameKeys')
    const appHitsBefore = await readMetric(telemetry, 'appKeyHits')
    await page.keyboard.press(`${MOD}+Shift+K`)
    await expect.poll(() => readMetric(telemetry, 'appKeyHits')).toBe(appHitsBefore + 1)
    // Standalone modifier keydowns (`Control`/`Meta`, `Shift`) forward to the remote canvas, while the `K` chord itself is intercepted by `appKeys`.
    expect(await readMetric(telemetry, 'frameKeys')).toBe(frameKeysBeforeApp + 2)
    await expect(telemetry).not.toContainText(/lastFrameKey:[kK]\b/)

    // Wheel over canvas fires `onWheel`.
    await frameCanvas.hover()
    await page.mouse.wheel(0, 120)
    await expect.poll(() => readMetric(telemetry, 'frameWheels')).toBeGreaterThanOrEqual(1)

    // Toggle fit to `contain`, clear bitmap (hit coordinates become `none`), then redraw.
    const drawsBeforeFit = await readMetric(telemetry, 'frameDraws')
    await frameSection.getByRole('button', { name: 'Toggle fit', exact: true }).click()
    await expect(telemetry).toContainText('frameFit:contain')
    await expect.poll(() => readMetric(telemetry, 'frameDraws')).toBeGreaterThan(drawsBeforeFit)

    await frameSection.getByRole('button', { name: 'Clear frame', exact: true }).click()
    await frameCanvas.click()
    await expect(telemetry).toContainText(/lastPointer:down@\d+,\d+ frameHit:none/)

    const drawsBeforeRedraw = await readMetric(telemetry, 'frameDraws')
    await frameSection.getByRole('button', { name: 'Draw frame', exact: true }).click()
    await expect.poll(() => readMetric(telemetry, 'frameDraws')).toBeGreaterThan(drawsBeforeRedraw)
    await frameCanvas.click()
    await expect(telemetry).toContainText(/lastPointer:down@\d+,\d+ frameHit:\d+,\d+/)
  })

  await test.step('container resize across [720, 360, 240] updates Terminal cols, FrameSurface size and OverviewStrip cleanly, followed by RTL & full responsive sweep', async () => {
    const resizesBefore = await readMetric(telemetry, 'termResizes')
    const widths = [720, 360, 240] as const
    const colsByWidth: number[] = []
    const frameWByWidth: number[] = []

    for (const width of widths) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expect.poll(() => readMetric(telemetry, 'frameW')).toBeLessThanOrEqual(width)
      await expect.poll(() => readMetric(telemetry, 'frameW')).toBeGreaterThan(0)
      const prevCols = colsByWidth[colsByWidth.length - 1]
      if (prevCols !== undefined) {
        await expect.poll(() => readMetric(telemetry, 'termCols')).toBeLessThan(prevCols)
      } else {
        await expect.poll(() => readMetric(telemetry, 'termCols')).toBeGreaterThan(0)
      }
      colsByWidth.push(await readMetric(telemetry, 'termCols'))
      frameWByWidth.push(await readMetric(telemetry, 'frameW'))
      await expect(overview).toBeVisible()
    }
    await setStageWidth(page, null)

    expect(colsByWidth[0]!).toBeGreaterThan(colsByWidth[1]!)
    expect(colsByWidth[1]!).toBeGreaterThan(colsByWidth[2]!)
    expect(colsByWidth[2]!).toBeGreaterThan(0)
    expect(await readMetric(telemetry, 'termResizes')).toBeGreaterThan(resizesBefore)
    await expect(terminalRoot.locator('.xterm-accessibility-tree [role="listitem"]')).toHaveCount(await readMetric(telemetry, 'termRows'))

    expect(frameWByWidth[0]!).toBeGreaterThan(frameWByWidth[1]!)
    expect(frameWByWidth[1]!).toBeGreaterThan(frameWByWidth[2]!)
    expect(frameWByWidth[2]!).toBeGreaterThan(0)

    // Full live viewport + container width + light/dark + RTL sweep preserving state.
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('termReady:true')
        await expect(telemetry).toContainText('lastCmd:ok')
        await expect(telemetry).toContainText('milestoneCount:2')
        await expect(telemetry).toContainText('voiceState:speaking')
        await expect(telemetry).toContainText('frameFit:contain')
      },
    })
  })

  assertNoErrors()
})

test.describe('Terminal and display surfaces on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap controls, terminal focus/write, VoiceOrb cycle, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'terminal')
    const telemetry = stage.getByTestId('terminal-telemetry')

    const terminalSection = stage.getByTestId('terminal-section')
    const motionSection = stage.getByTestId('motion-display-section')
    const surfacesSection = stage.getByTestId('surfaces-section')
    const frameSection = stage.getByTestId('frame-surface-section')

    const terminalRoot = terminalSection.locator('[data-slot="terminal"]')
    const xtermScreen = terminalRoot.locator('.xterm-screen')
    const xtermRows = terminalRoot.locator('.xterm-rows')
    const xtermTextarea = terminalRoot.locator('textarea.xterm-helper-textarea')
    const overview = terminalSection.locator('[data-slot="overview-strip"]')

    await expect(telemetry).toContainText('termReady:true')
    await expect.poll(() => readMetric(telemetry, 'termWrites')).toBeGreaterThanOrEqual(1)
    await expect.poll(() => readMetric(telemetry, 'frameDraws')).toBeGreaterThanOrEqual(1)

    // Tap Write line and tap terminal to focus & type real input.
    await terminalSection.getByRole('button', { name: 'Write line', exact: true }).tap()
    await expect(xtermRows).toContainText('probe-output-1')

    await xtermScreen.tap()
    await expect(xtermTextarea).toBeFocused()
    await page.keyboard.type('tap')
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('lastCmd:tap')
    await expect(xtermRows).toContainText('echo: tap')

    // Coarse-pointer OverviewStrip expands to at least 44px wide for comfortable touch seeking.
    const overviewBox = (await overview.boundingBox())!
    expect(overviewBox.width).toBeGreaterThanOrEqual(43.5)

    // Tap MotionText, DotMatrix and Milestone controls.
    await motionSection.getByRole('button', { name: 'Cycle status', exact: true }).tap()
    await expect(motionSection.getByTestId('motion-text-word')).toContainText('Tests running')
    await motionSection.getByRole('button', { name: 'Cycle matrix', exact: true }).tap()
    await expect(motionSection.locator('[data-slot="dot-matrix"]')).toHaveAttribute('aria-label', 'Signal matrix: wave')
    await motionSection.getByRole('button', { name: 'Complete milestone', exact: true }).tap()
    await expect(motionSection.getByTestId('milestone-badge')).toHaveText('Completed #1')

    // Tap MaterialSurface texture cycle and VoiceOrb 4-state cycle.
    await surfacesSection.getByRole('button', { name: 'Cycle texture', exact: true }).tap()
    await expect(surfacesSection.locator('[data-slot="material-surface"]')).toHaveAttribute('data-texture', 'paper')

    const voiceHost = surfacesSection.getByTestId('voice-orb-host')
    const voiceMeter = voiceHost.getByRole('meter')
    const voiceStatus = voiceHost.getByRole('status')
    const cycleVoiceBtn = voiceHost.getByRole('button', { name: 'Cycle voice state', exact: true })

    await expect(voiceStatus).toHaveText('Idle')
    await cycleVoiceBtn.tap()
    await expect(voiceMeter).toHaveAttribute('aria-label', 'Listening')
    await expect(voiceStatus).toHaveText('Listening')
    await cycleVoiceBtn.tap()
    await expect(voiceMeter).toHaveAttribute('aria-label', 'Thinking')
    await expect(voiceStatus).toHaveText('Thinking')
    await cycleVoiceBtn.tap()
    await expect(voiceMeter).toHaveAttribute('aria-label', 'Speaking')
    await expect(voiceStatus).toHaveText('Speaking')

    // Tap FrameSurface canvas and toggle fit.
    const frameCanvas = frameSection.getByRole('application', { name: 'Live frame canvas', exact: true })
    await frameCanvas.scrollIntoViewIfNeeded()
    await frameCanvas.tap()
    await expect.poll(() => readMetric(telemetry, 'framePointers')).toBeGreaterThanOrEqual(2)
    await expect(telemetry).toContainText(/lastPointer:down@\d+,\d+ frameHit:\d+,\d+/)
    await frameSection.getByRole('button', { name: 'Toggle fit', exact: true }).tap()
    await expect(telemetry).toContainText('frameFit:contain')

    // Move focus off buttons before touch target and contrast audits.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
