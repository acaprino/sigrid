# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: components\terminal.spec.ts >> Terminal, OverviewStrip, motion displays, MaterialSurface, VoiceOrb and FrameSurface behavior, resizing and adaptivity
- Location: test\browser\components\terminal.spec.ts:72:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('[data-bench-stage]').getByTestId('terminal-telemetry')
Expected pattern: /lastPointer:down@\d+,\d+ frameHit:\d+,\d+/
Received string:  "termReady:true termCols:189 termRows:14 termResizes:2 termWrites:4 termLines:60 termViewportY:46 termDataCount:10 lastCmd:ok appKeyHits:1 blockedKeyHits:0 lookScheme:light readOnly:false overviewSeeks:6 lastSeek:46 archiveSeeks:1 lastArchiveSeek:3 statusIdx:2 matrixState:peak milestoneCount:2 surfaceTex:mesh silkLevel:0.55 voiceState:speaking voiceLevel:92 frameW:1406 frameH:222 frameDraws:2 frameFit:fill framePointers:2 lastPointer:down@703,111|frame:703,111 frameWheels:0 frameKeys:0 lastFrameKey:none"
Timeout: 5000ms

Call log:
  - Expect "toContainText" locator('[data-bench-stage]').getByTestId('terminal-telemetry') with timeout 5000ms
  - waiting for locator('[data-bench-stage]').getByTestId('terminal-telemetry')
    14 × locator resolved to <span data-slot="text" data-variant="muted" class="text-ink-mute" data-testid="terminal-telemetry">termReady:true termCols:189 termRows:14 termResiz…</span>
       - unexpected value "termReady:true termCols:189 termRows:14 termResizes:2 termWrites:4 termLines:60 termViewportY:46 termDataCount:10 lastCmd:ok appKeyHits:1 blockedKeyHits:0 lookScheme:light readOnly:false overviewSeeks:6 lastSeek:46 archiveSeeks:1 lastArchiveSeek:3 statusIdx:2 matrixState:peak milestoneCount:2 surfaceTex:mesh silkLevel:0.55 voiceState:speaking voiceLevel:92 frameW:1406 frameH:222 frameDraws:2 frameFit:fill framePointers:2 lastPointer:down@703,111|frame:703,111 frameWheels:0 frameKeys:0 lastFrameKey:none"

```

```yaml
- text: termReady:true termCols:189 termRows:14 termResizes:2 termWrites:4 termLines:60 termViewportY:46 termDataCount:10 lastCmd:ok appKeyHits:1 blockedKeyHits:0 lookScheme:light readOnly:false overviewSeeks:6 lastSeek:46 archiveSeeks:1 lastArchiveSeek:3 statusIdx:2 matrixState:peak milestoneCount:2 surfaceTex:mesh silkLevel:0.55 voiceState:speaking voiceLevel:92 frameW:1406 frameH:222 frameDraws:2 frameFit:fill framePointers:2 lastPointer:down@703,111|frame:703,111 frameWheels:0 frameKeys:0 lastFrameKey:none
```

# Test source

```ts
  334 |     await expect(surface).toHaveAttribute('data-texture', 'silk')
  335 |     await stepSilkBtn.click()
  336 |     await expect(telemetry).toContainText('silkLevel:0.55')
  337 | 
  338 |     await cycleTexBtn.click()
  339 |     await expect(surface).toHaveAttribute('data-texture', 'fibra')
  340 |     await expect(surface).toContainText('Surface backdrop: fibra')
  341 | 
  342 |     // On time-based shader `fibra`, verify WebGL animation ticks under `no-preference` (when WebGL 2 is active)
  343 |     // and halts completely under `reducedMotion: 'reduce'`.
  344 |     await surface.scrollIntoViewIfNeeded()
  345 |     await page.emulateMedia({ reducedMotion: 'no-preference' })
  346 |     await waitFrames(page, 3)
  347 |     const fibraCanvas = surface.locator('canvas')
  348 |     await expect(fibraCanvas).toHaveCount(1)
  349 |     const isWebGL2Live = await fibraCanvas.evaluate((el) => el.hasAttribute('data-live'))
  350 |     if (isWebGL2Live) {
  351 |       await resetWebGLDraws(page)
  352 |       await expect.poll(() => getWebGLDraws(page), { timeout: 2000 }).toBeGreaterThan(0)
  353 |     }
  354 | 
  355 |     await page.emulateMedia({ reducedMotion: 'reduce' })
  356 |     await waitFrames(page, 3)
  357 |     await resetWebGLDraws(page)
  358 |     await page.waitForTimeout(160)
  359 |     expect(await getWebGLDraws(page)).toBe(0)
  360 | 
  361 |     // Light and dark contrast checks on `fibra` too.
  362 |     await expectCleanAudit(page)
  363 |     await setBenchState(page, { scheme: 'dark' })
  364 |     await expectCleanAudit(page)
  365 |     await setBenchState(page, { scheme: 'light' })
  366 | 
  367 |     // Verify `node-pulse` and `ember-glow` render cleanly with readable Card content, then return to `mesh`.
  368 |     await cycleTexBtn.click()
  369 |     await expect(surface).toHaveAttribute('data-texture', 'node-pulse')
  370 |     await expect(surface).toContainText('Surface backdrop: node-pulse')
  371 | 
  372 |     await cycleTexBtn.click()
  373 |     await expect(surface).toHaveAttribute('data-texture', 'ember-glow')
  374 |     await expect(surface).toContainText('Surface backdrop: ember-glow')
  375 | 
  376 |     await cycleTexBtn.click()
  377 |     await expect(surface).toHaveAttribute('data-texture', 'mesh')
  378 | 
  379 |     // VoiceOrb cycles through `Idle` -> `Listening` -> `Thinking` -> `Speaking` with accessible meter + status + scale.
  380 |     const voiceHost = surfacesSection.getByTestId('voice-orb-host')
  381 |     const voiceOrb = voiceHost.locator('[data-slot="voice-orb"]')
  382 |     const voiceMeter = voiceOrb.getByRole('meter')
  383 |     const voiceStatus = voiceOrb.getByRole('status')
  384 |     const voiceLevel = voiceOrb.locator('[data-slot="voice-orb-level"]')
  385 |     const cycleVoiceBtn = voiceHost.getByRole('button', { name: 'Cycle voice state', exact: true })
  386 | 
  387 |     const expectedStates = [
  388 |       { label: 'Idle', value: '0', id: 'idle' },
  389 |       { label: 'Listening', value: '45', id: 'listening' },
  390 |       { label: 'Thinking', value: '65', id: 'thinking' },
  391 |       { label: 'Speaking', value: '92', id: 'speaking' },
  392 |     ] as const
  393 | 
  394 |     const scales: number[] = []
  395 |     for (let idx = 0; idx < expectedStates.length; idx += 1) {
  396 |       const state = expectedStates[idx]!
  397 |       if (idx > 0) await cycleVoiceBtn.click()
  398 |       await expect(voiceMeter).toHaveAttribute('aria-label', state.label)
  399 |       await expect(voiceMeter).toHaveAttribute('aria-valuemin', '0')
  400 |       await expect(voiceMeter).toHaveAttribute('aria-valuemax', '100')
  401 |       await expect(voiceMeter).toHaveAttribute('aria-valuenow', state.value)
  402 |       await expect(voiceStatus).toHaveText(state.label)
  403 |       await expect(telemetry).toContainText(`voiceState:${state.id}`)
  404 |       scales.push(await readOrbScale(voiceLevel))
  405 |     }
  406 |     expect(scales[0]!).toBeLessThan(scales[1]!)
  407 |     expect(scales[1]!).toBeLessThan(scales[2]!)
  408 |     expect(scales[2]!).toBeLessThan(scales[3]!)
  409 | 
  410 |     // VoiceOrb respects reduced motion for its transform transition.
  411 |     expect(await voiceLevel.evaluate((el) => (el as HTMLElement).style.transition)).toBe('')
  412 |     await page.emulateMedia({ reducedMotion: 'no-preference' })
  413 |     await expect
  414 |       .poll(() => voiceLevel.evaluate((el) => (el as HTMLElement).style.transition))
  415 |       .toContain('transform')
  416 |     await page.emulateMedia({ reducedMotion: 'reduce' })
  417 |     await expect
  418 |       .poll(() => voiceLevel.evaluate((el) => (el as HTMLElement).style.transition))
  419 |       .toBe('')
  420 |   })
  421 | 
  422 |   await test.step('FrameSurface renders bitmap, fires pointer/wheel/keyboard telemetry, honors appKeys, and toggles fit/clear', async () => {
  423 |     const frameCanvas = frameSection.getByRole('application', { name: 'Live frame canvas', exact: true })
  424 |     await expect(frameCanvas).toBeVisible()
  425 |     await expect.poll(() => readMetric(telemetry, 'frameW')).toBeGreaterThan(0)
  426 |     await expect.poll(() => readMetric(telemetry, 'frameH')).toBeGreaterThan(0)
  427 |     await expect.poll(() => readMetric(telemetry, 'frameDraws')).toBeGreaterThanOrEqual(1)
  428 | 
  429 |     // Pointer click focuses the canvas and emits both CSS-box and bitmap-frame coordinates.
  430 |     await frameCanvas.scrollIntoViewIfNeeded()
  431 |     await frameCanvas.click()
  432 |     await expect(frameCanvas).toBeFocused()
  433 |     await expect.poll(() => readMetric(telemetry, 'framePointers')).toBeGreaterThanOrEqual(2)
> 434 |     await expect(telemetry).toContainText(/lastPointer:down@\d+,\d+ frameHit:\d+,\d+/)
      |                             ^ Error: expect(locator).toContainText(expected) failed
  435 | 
  436 |     // Keyboard events fire `onKey`, while declared `appKeys` (`Ctrl/Cmd+Shift+K`) passes to `CommandsProvider`.
  437 |     await page.keyboard.press('ArrowRight')
  438 |     await expect(telemetry).toContainText('lastFrameKey:ArrowRight')
  439 |     await page.keyboard.press('a')
  440 |     await expect(telemetry).toContainText('lastFrameKey:a')
  441 |     await expect.poll(() => readMetric(telemetry, 'frameKeys')).toBeGreaterThanOrEqual(2)
  442 | 
  443 |     const frameKeysBeforeApp = await readMetric(telemetry, 'frameKeys')
  444 |     const appHitsBefore = await readMetric(telemetry, 'appKeyHits')
  445 |     await page.keyboard.press(`${MOD}+Shift+K`)
  446 |     await expect.poll(() => readMetric(telemetry, 'appKeyHits')).toBe(appHitsBefore + 1)
  447 |     // Standalone modifier keydowns (`Control`/`Meta`, `Shift`) forward to the remote canvas, while the `K` chord itself is intercepted by `appKeys`.
  448 |     expect(await readMetric(telemetry, 'frameKeys')).toBe(frameKeysBeforeApp + 2)
  449 |     await expect(telemetry).not.toContainText(/lastFrameKey:[kK]\b/)
  450 | 
  451 |     // Wheel over canvas fires `onWheel`.
  452 |     await frameCanvas.hover()
  453 |     await page.mouse.wheel(0, 120)
  454 |     await expect.poll(() => readMetric(telemetry, 'frameWheels')).toBeGreaterThanOrEqual(1)
  455 | 
  456 |     // Toggle fit to `contain`, clear bitmap (hit coordinates become `none`), then redraw.
  457 |     const drawsBeforeFit = await readMetric(telemetry, 'frameDraws')
  458 |     await frameSection.getByRole('button', { name: 'Toggle fit', exact: true }).click()
  459 |     await expect(telemetry).toContainText('frameFit:contain')
  460 |     await expect.poll(() => readMetric(telemetry, 'frameDraws')).toBeGreaterThan(drawsBeforeFit)
  461 | 
  462 |     await frameSection.getByRole('button', { name: 'Clear frame', exact: true }).click()
  463 |     await frameCanvas.click()
  464 |     await expect(telemetry).toContainText(/lastPointer:down@\d+,\d+ frameHit:none/)
  465 | 
  466 |     const drawsBeforeRedraw = await readMetric(telemetry, 'frameDraws')
  467 |     await frameSection.getByRole('button', { name: 'Draw frame', exact: true }).click()
  468 |     await expect.poll(() => readMetric(telemetry, 'frameDraws')).toBeGreaterThan(drawsBeforeRedraw)
  469 |     await frameCanvas.click()
  470 |     await expect(telemetry).toContainText(/lastPointer:down@\d+,\d+ frameHit:\d+,\d+/)
  471 |   })
  472 | 
  473 |   await test.step('container resize across [720, 360, 240] updates Terminal cols, FrameSurface size and OverviewStrip cleanly, followed by RTL & full responsive sweep', async () => {
  474 |     const resizesBefore = await readMetric(telemetry, 'termResizes')
  475 |     const widths = [720, 360, 240] as const
  476 |     const colsByWidth: number[] = []
  477 |     const frameWByWidth: number[] = []
  478 | 
  479 |     for (const width of widths) {
  480 |       await setStageWidth(page, width)
  481 |       await expectNoHorizontalOverflow(stage)
  482 |       await expect.poll(() => readMetric(telemetry, 'frameW')).toBeLessThanOrEqual(width)
  483 |       await expect.poll(() => readMetric(telemetry, 'frameW')).toBeGreaterThan(0)
  484 |       const prevCols = colsByWidth[colsByWidth.length - 1]
  485 |       if (prevCols !== undefined) {
  486 |         await expect.poll(() => readMetric(telemetry, 'termCols')).toBeLessThan(prevCols)
  487 |       } else {
  488 |         await expect.poll(() => readMetric(telemetry, 'termCols')).toBeGreaterThan(0)
  489 |       }
  490 |       colsByWidth.push(await readMetric(telemetry, 'termCols'))
  491 |       frameWByWidth.push(await readMetric(telemetry, 'frameW'))
  492 |       await expect(overview).toBeVisible()
  493 |     }
  494 |     await setStageWidth(page, null)
  495 | 
  496 |     expect(colsByWidth[0]!).toBeGreaterThan(colsByWidth[1]!)
  497 |     expect(colsByWidth[1]!).toBeGreaterThan(colsByWidth[2]!)
  498 |     expect(colsByWidth[2]!).toBeGreaterThan(0)
  499 |     expect(await readMetric(telemetry, 'termResizes')).toBeGreaterThan(resizesBefore)
  500 | 
  501 |     expect(frameWByWidth[0]!).toBeGreaterThan(frameWByWidth[1]!)
  502 |     expect(frameWByWidth[1]!).toBeGreaterThan(frameWByWidth[2]!)
  503 |     expect(frameWByWidth[2]!).toBeGreaterThan(0)
  504 | 
  505 |     // Full live viewport + container width + light/dark + RTL sweep preserving state.
  506 |     await expectResponsiveSweep(page, stage, {
  507 |       containerWidths: [720, 360, 240],
  508 |       preserveState: async () => {
  509 |         await expect(telemetry).toContainText('termReady:true')
  510 |         await expect(telemetry).toContainText('lastCmd:ok')
  511 |         await expect(telemetry).toContainText('milestoneCount:2')
  512 |         await expect(telemetry).toContainText('voiceState:speaking')
  513 |         await expect(telemetry).toContainText('frameFit:contain')
  514 |       },
  515 |     })
  516 |   })
  517 | 
  518 |   assertNoErrors()
  519 | })
  520 | 
  521 | test.describe('Terminal and display surfaces on touch mobile', () => {
  522 |   test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  523 | 
  524 |   test('tap controls, terminal focus/write, VoiceOrb cycle, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
  525 |     const { stage, assertNoErrors } = await openBench(page, 'terminal')
  526 |     const telemetry = stage.getByTestId('terminal-telemetry')
  527 | 
  528 |     const terminalSection = stage.getByTestId('terminal-section')
  529 |     const motionSection = stage.getByTestId('motion-display-section')
  530 |     const surfacesSection = stage.getByTestId('surfaces-section')
  531 |     const frameSection = stage.getByTestId('frame-surface-section')
  532 | 
  533 |     const terminalRoot = terminalSection.locator('[data-slot="terminal"]')
  534 |     const xtermScreen = terminalRoot.locator('.xterm-screen')
```