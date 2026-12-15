# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: components\terminal.spec.ts >> Terminal and display surfaces on touch mobile >> tap controls, terminal focus/write, VoiceOrb cycle, 44px touch targets and mobile audit pass in light, dark and RTL
- Location: test\browser\components\terminal.spec.ts:524:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('[data-bench-stage]').getByTestId('terminal-telemetry')
Expected pattern: /lastPointer:down@\d+,\d+ frameHit:\d+,\d+/
Received string:  "termReady:true termCols:36 termRows:12 termResizes:2 termWrites:3 termLines:60 termViewportY:48 termDataCount:4 lastCmd:tap appKeyHits:0 blockedKeyHits:0 lookScheme:light readOnly:false overviewSeeks:0 lastSeek:-1 archiveSeeks:0 lastArchiveSeek:-1 statusIdx:1 matrixState:wave milestoneCount:1 surfaceTex:paper silkLevel:0.2 voiceState:speaking voiceLevel:92 frameW:356 frameH:222 frameDraws:2 frameFit:fill framePointers:2 lastPointer:down@178,111|frame:178,111 frameWheels:0 frameKeys:0 lastFrameKey:none"
Timeout: 5000ms

Call log:
  - Expect "toContainText" locator('[data-bench-stage]').getByTestId('terminal-telemetry') with timeout 5000ms
  - waiting for locator('[data-bench-stage]').getByTestId('terminal-telemetry')
    14 × locator resolved to <span data-slot="text" data-variant="muted" class="text-ink-mute" data-testid="terminal-telemetry">termReady:true termCols:36 termRows:12 termResize…</span>
       - unexpected value "termReady:true termCols:36 termRows:12 termResizes:2 termWrites:3 termLines:60 termViewportY:48 termDataCount:4 lastCmd:tap appKeyHits:0 blockedKeyHits:0 lookScheme:light readOnly:false overviewSeeks:0 lastSeek:-1 archiveSeeks:0 lastArchiveSeek:-1 statusIdx:1 matrixState:wave milestoneCount:1 surfaceTex:paper silkLevel:0.2 voiceState:speaking voiceLevel:92 frameW:356 frameH:222 frameDraws:2 frameFit:fill framePointers:2 lastPointer:down@178,111|frame:178,111 frameWheels:0 frameKeys:0 lastFrameKey:none"

```

```yaml
- text: termReady:true termCols:36 termRows:12 termResizes:2 termWrites:3 termLines:60 termViewportY:48 termDataCount:4 lastCmd:tap appKeyHits:0 blockedKeyHits:0 lookScheme:light readOnly:false overviewSeeks:0 lastSeek:-1 archiveSeeks:0 lastArchiveSeek:-1 statusIdx:1 matrixState:wave milestoneCount:1 surfaceTex:paper silkLevel:0.2 voiceState:speaking voiceLevel:92 frameW:356 frameH:222 frameDraws:2 frameFit:fill framePointers:2 lastPointer:down@178,111|frame:178,111 frameWheels:0 frameKeys:0 lastFrameKey:none
```

# Test source

```ts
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
  535 |     const xtermRows = terminalRoot.locator('.xterm-rows')
  536 |     const xtermTextarea = terminalRoot.locator('textarea.xterm-helper-textarea')
  537 |     const overview = terminalSection.locator('[data-slot="overview-strip"]')
  538 | 
  539 |     await expect(telemetry).toContainText('termReady:true')
  540 |     await expect.poll(() => readMetric(telemetry, 'termWrites')).toBeGreaterThanOrEqual(1)
  541 |     await expect.poll(() => readMetric(telemetry, 'frameDraws')).toBeGreaterThanOrEqual(1)
  542 | 
  543 |     // Tap Write line and tap terminal to focus & type real input.
  544 |     await terminalSection.getByRole('button', { name: 'Write line', exact: true }).tap()
  545 |     await expect(xtermRows).toContainText('probe-output-1')
  546 | 
  547 |     await xtermScreen.tap()
  548 |     await expect(xtermTextarea).toBeFocused()
  549 |     await page.keyboard.type('tap')
  550 |     await page.keyboard.press('Enter')
  551 |     await expect(telemetry).toContainText('lastCmd:tap')
  552 |     await expect(xtermRows).toContainText('echo: tap')
  553 | 
  554 |     // Coarse-pointer OverviewStrip expands to at least 44px wide for comfortable touch seeking.
  555 |     const overviewBox = (await overview.boundingBox())!
  556 |     expect(overviewBox.width).toBeGreaterThanOrEqual(43.5)
  557 | 
  558 |     // Tap MotionText, DotMatrix and Milestone controls.
  559 |     await motionSection.getByRole('button', { name: 'Cycle status', exact: true }).tap()
  560 |     await expect(motionSection.getByTestId('motion-text-word')).toContainText('Tests running')
  561 |     await motionSection.getByRole('button', { name: 'Cycle matrix', exact: true }).tap()
  562 |     await expect(motionSection.locator('[data-slot="dot-matrix"]')).toHaveAttribute('aria-label', 'Signal matrix: wave')
  563 |     await motionSection.getByRole('button', { name: 'Complete milestone', exact: true }).tap()
  564 |     await expect(motionSection.getByTestId('milestone-badge')).toHaveText('Completed #1')
  565 | 
  566 |     // Tap MaterialSurface texture cycle and VoiceOrb 4-state cycle.
  567 |     await surfacesSection.getByRole('button', { name: 'Cycle texture', exact: true }).tap()
  568 |     await expect(surfacesSection.locator('[data-slot="material-surface"]')).toHaveAttribute('data-texture', 'paper')
  569 | 
  570 |     const voiceHost = surfacesSection.getByTestId('voice-orb-host')
  571 |     const voiceMeter = voiceHost.getByRole('meter')
  572 |     const voiceStatus = voiceHost.getByRole('status')
  573 |     const cycleVoiceBtn = voiceHost.getByRole('button', { name: 'Cycle voice state', exact: true })
  574 | 
  575 |     await expect(voiceStatus).toHaveText('Idle')
  576 |     await cycleVoiceBtn.tap()
  577 |     await expect(voiceMeter).toHaveAttribute('aria-label', 'Listening')
  578 |     await expect(voiceStatus).toHaveText('Listening')
  579 |     await cycleVoiceBtn.tap()
  580 |     await expect(voiceMeter).toHaveAttribute('aria-label', 'Thinking')
  581 |     await expect(voiceStatus).toHaveText('Thinking')
  582 |     await cycleVoiceBtn.tap()
  583 |     await expect(voiceMeter).toHaveAttribute('aria-label', 'Speaking')
  584 |     await expect(voiceStatus).toHaveText('Speaking')
  585 | 
  586 |     // Tap FrameSurface canvas and toggle fit.
  587 |     const frameCanvas = frameSection.getByRole('application', { name: 'Live frame canvas', exact: true })
  588 |     await frameCanvas.scrollIntoViewIfNeeded()
  589 |     await frameCanvas.tap()
  590 |     await expect.poll(() => readMetric(telemetry, 'framePointers')).toBeGreaterThanOrEqual(2)
> 591 |     await expect(telemetry).toContainText(/lastPointer:down@\d+,\d+ frameHit:\d+,\d+/)
      |                             ^ Error: expect(locator).toContainText(expected) failed
  592 |     await frameSection.getByRole('button', { name: 'Toggle fit', exact: true }).tap()
  593 |     await expect(telemetry).toContainText('frameFit:contain')
  594 | 
  595 |     // Move focus off buttons before touch target and contrast audits.
  596 |     await stage.getByRole('heading', { level: 1 }).tap()
  597 |     await waitFrames(page, 2)
  598 | 
  599 |     await expectNoHorizontalOverflow(stage)
  600 |     await expectTouchTargets(stage, 44)
  601 |     await expectCleanAudit(page, { touch: true })
  602 | 
  603 |     await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
  604 |     await waitFrames(page, 2)
  605 |     await expectNoHorizontalOverflow(stage)
  606 |     await expectCleanAudit(page, { touch: true })
  607 | 
  608 |     await setBenchState(page, { scheme: 'light', dir: 'rtl' })
  609 |     await waitFrames(page, 2)
  610 |     await expectNoHorizontalOverflow(stage)
  611 |     await expectTouchTargets(stage, 44)
  612 |     await expectCleanAudit(page, { touch: true })
  613 | 
  614 |     await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
  615 |     await waitFrames(page, 2)
  616 |     await expectNoHorizontalOverflow(stage)
  617 |     await expectTouchTargets(stage, 44)
  618 |     await expectCleanAudit(page, { touch: true })
  619 | 
  620 |     assertNoErrors()
  621 |   })
  622 | })
  623 | 
```