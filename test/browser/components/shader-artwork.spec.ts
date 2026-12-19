// The optional Sigrid backdrop must stay useful without WebGPU and stop drawing when paused.
import { expect, test } from 'playwright/test'
import { expectResponsiveSweep, openBench, setBenchState, waitFrames } from '../helpers/component-contract'

test('ShaderArtwork keeps a still, honours motion settings and redraws edits on demand', async ({ page }) => {
  // Observe real queue submissions. A stationary image alone cannot prove the GPU stopped.
  await page.addInitScript(() => {
    const queue = (window as unknown as { GPUQueue?: { prototype: { submit: (...args: unknown[]) => void } } }).GPUQueue
    if (!queue) return
    const submit = queue.prototype.submit
    let count = 0
    Object.defineProperty(window, 'shaderSubmissions', { get: () => count })
    queue.prototype.submit = function (...args) {
      count++
      return submit.apply(this, args)
    }
  })
  const { stage, assertNoErrors } = await openBench(page, 'shader-artwork', { motion: 'premium' })
  const art = stage.getByRole('img', { name: 'Fluted glass' })
  const canvas = art.locator('canvas')
  const still = art.locator('img')
  const submissions = () => page.evaluate(() => (window as unknown as { shaderSubmissions: number }).shaderSubmissions)

  await test.step('the system preference and the app can each select the poster alone', async () => {
    await expect(still).toBeVisible()
    const control = art.locator('..').getByRole('button', { name: 'Wider flutes' })
    await expect(control).toBeVisible()
    await control.focus()
    await expect(control).toBeFocused()
    await expect.poll(() => still.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    await expect(canvas).toHaveCount(0)
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(canvas).toHaveCount(0)
    await setBenchState(page, { motion: 'calm' })
    await expect(canvas).toHaveCount(0)
    await expectResponsiveSweep(page, stage, { preserveState: async () => { await expect(still).toBeVisible() } })
  })

  await test.step('a paused edit paints once and the loop resumes only when requested', async () => {
    await setBenchState(page, { motion: 'premium' })
    const status = stage.getByRole('status')
    await expect(status).toHaveText(/Rendered|No WebGPU/, { timeout: 15000 })
    await expect(still).toBeVisible()
    if (await status.textContent() === 'No WebGPU') return
    const pause = stage.getByRole('button', { name: 'Pause' })
    await pause.focus()
    await pause.press('Space')
    await expect(pause).toHaveAttribute('aria-pressed', 'true')
    await waitFrames(page, 5)
    const stopped = await submissions()
    expect(stopped).toBeGreaterThan(0)
    const first = await canvas.screenshot()
    await waitFrames(page, 6)
    expect(await submissions()).toBe(stopped)
    await stage.getByRole('button', { name: 'Wider flutes' }).click()
    await expect.poll(submissions).toBeGreaterThan(stopped)
    await expect.poll(() => canvas.screenshot()).not.toEqual(first)
    const edited = await submissions()
    await waitFrames(page, 6)
    expect(await submissions()).toBe(edited)
    await pause.click()
    await expect.poll(submissions).toBeGreaterThan(edited + 2)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitFrames(page, 5)
    const reduced = await submissions()
    await waitFrames(page, 6)
    expect(await submissions()).toBe(reduced)
    await stage.getByRole('button', { name: 'Wider flutes' }).click()
    await expect(canvas).toHaveCount(0)
  })
  assertNoErrors()
})
