// System Playwright E2E suite for Sigrid's procedural Web Audio Sound System:
// opt-in silence, real AudioContext synthesis (zero WAV fetches), commit/toggle/reject/detent cues,
// all 7 sound packs, volume/mute, prefers-reduced-motion gating, localStorage persistence, resizing & mobile audit.
import { expect, test } from 'playwright/test'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  getAudioSpy,
  getInteractionEvents,
  installAudioSpy,
  openBench,
  resetAudioSpy,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

const ALL_PACKS = ['Precision', 'Felt', 'Telemetry', 'Mechanical', 'Warm', 'Editorial', 'Chrono'] as const

test('Sound system synthesis, opt-in silence, reduced motion, all 7 packs, persistence and adaptivity', async ({ page }) => {
  await installAudioSpy(page)
  const { stage, audioRequests, assertNoErrors } = await openBench(page, 'sound-system')
  const telemetry = stage.getByTestId('sound-telemetry')

  await test.step('stays completely silent while opt-in sound is disabled', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(telemetry).toContainText('enabled:false')
    await stage.getByRole('button', { name: 'Commit action' }).click()
    await stage.getByRole('button', { name: 'Toggle like' }).click()
    await stage.getByRole('button', { name: 'Blocked action' }).click({ force: true })

    const spy = await getAudioSpy(page)
    expect(spy.oscillatorsStarted).toBe(0)
    expect(spy.buffersStarted).toBe(0)
    expect(audioRequests).toEqual([])
  })

  await test.step('prefers-reduced-motion silences sound when respectReducedMotion is on, and voices when off', async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const enableSwitch = stage.getByRole('switch', { name: /Interaction sound/i }).locator('..')
    const playPreview = stage.getByRole('button', { name: 'Listen', exact: true })
    await enableSwitch.click()
    await expect(telemetry).toContainText('enabled:true')
    await expect(playPreview).toHaveAttribute('aria-disabled', 'true')

    await resetAudioSpy(page)
    await stage.getByTestId('audition-pack').click()
    await expect(telemetry).toContainText('audition:precision:0')
    expect((await getAudioSpy(page)).oscillatorsStarted).toBe(0)

    // Disabling respectReducedMotion enables SoundSettings Listen preview even under prefers-reduced-motion: reduce.
    const reducedSwitch = stage.getByRole('switch', { name: 'Respect reduced motion' }).locator('..')
    await reducedSwitch.click()
    await expect(playPreview).not.toHaveAttribute('aria-disabled', 'true')
    await resetAudioSpy(page)
    await playPreview.click()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)
    await expect(stage.getByRole('status').filter({ hasText: /\S/ })).toHaveCount(0)

    await resetAudioSpy(page)
    await stage.getByTestId('audition-pack').click()
    await expect(telemetry).toContainText('audition:precision:7')
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)

    // Restore normal motion & respectReducedMotion for live cue tests.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await reducedSwitch.click()
  })

  await test.step('interactive UI controls emit bridge events and schedule real Web Audio synthesis on commit, toggle, reject and hold detent', async () => {
    await clearInteractionEvents(page)
    await resetAudioSpy(page)

    await stage.getByRole('button', { name: 'Commit action' }).click()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)
    await page.waitForTimeout(45)

    const beforeToggle = (await getAudioSpy(page)).oscillatorsStarted
    await stage.getByRole('button', { name: 'Toggle like' }).click()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(beforeToggle)
    await page.waitForTimeout(45)

    const beforeReject = (await getAudioSpy(page)).oscillatorsStarted
    await stage.getByRole('button', { name: 'Blocked action' }).click({ force: true })
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(beforeReject)
    await page.waitForTimeout(45)

    const beforeHold = (await getAudioSpy(page)).oscillatorsStarted
    const holdBtn = stage.getByTestId('sound-hold-btn')
    const box = (await holdBtn.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await expect(telemetry).toContainText('holds:1', { timeout: 2000 })
    await page.mouse.up()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(beforeHold)

    const events = await getInteractionEvents(page)
    expect(events.some((e) => e.kind === 'commit')).toBe(true)
    expect(events.some((e) => e.kind === 'reject')).toBe(true)
    expect(events.some((e) => e.kind === 'detent')).toBe(true)
    expect(audioRequests).toEqual([])
  })

  await test.step('all 7 acoustic packs synthesize all 7 cues procedurally with zero WAV requests', async () => {
    const packSelect = stage.getByRole('combobox', { name: 'Sound pack' })
    for (const label of ALL_PACKS) {
      await packSelect.click()
      await page.getByRole('option', { name: label, exact: true }).click()
      await resetAudioSpy(page)
      await stage.getByTestId('audition-pack').click()
      await expect(telemetry).toContainText(`audition:${label.toLowerCase()}:7`)
      await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThanOrEqual(7)
    }
    expect(audioRequests).toEqual([])
  })

  await test.step('zero volume mutes playback and useKeptSound persists settings across reload', async () => {
    const volumeSlider = stage.getByRole('slider', { name: /Volume/i })
    await volumeSlider.focus()
    await volumeSlider.press('Home')
    await expect(telemetry).toContainText('vol:0')

    await resetAudioSpy(page)
    await stage.getByTestId('audition-pack').click()
    await expect(telemetry).toContainText('audition:chrono:0')
    expect((await getAudioSpy(page)).oscillatorsStarted).toBe(0)

    await volumeSlider.press('PageUp')
    await expect(telemetry).not.toContainText('vol:0')

    await page.reload()
    await expect(page.locator('[data-bench-ready="sound-system"]')).toBeVisible()
    await expect(stage.getByTestId('sound-telemetry')).toContainText('enabled:true')
  })

  await test.step('SoundSettings adapts cleanly across viewports, narrow containers, light/dark and RTL', async () => {
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 420, 320],
    })
  })

  expect(audioRequests).toEqual([])
  assertNoErrors()
})

test.describe('Sound system on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch toggling, audition and mobile audit pass in light, dark and RTL', async ({ page }) => {
    await installAudioSpy(page)
    const { stage, audioRequests, assertNoErrors } = await openBench(page, 'sound-system')
    await page.emulateMedia({ reducedMotion: 'no-preference' })

    await stage.getByRole('switch', { name: /Interaction sound/i }).locator('..').tap()
    await stage.getByTestId('audition-pack').tap()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)

    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    expect(audioRequests).toEqual([])
    assertNoErrors()
  })
})
