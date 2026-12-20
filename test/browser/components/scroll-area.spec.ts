// A failed refresh must release the gesture just as a successful refresh does.
import { expect, test } from 'playwright/test'
import { expectCleanAudit, getInteractionEvents, openBench, setBenchState } from '../helpers/component-contract'

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

test('ScrollArea cancels a pull and recovers from thrown and rejected refreshes', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'scroll-area', { motion: 'premium' })
  const files = stage.getByRole('region', { name: 'Files' })
  const status = files.getByRole('status')
  const cdp = await page.context().newCDPSession(page)
  async function pull(cancel = false) {
    const box = await files.boundingBox()
    if (!box) throw new Error('Files region missing')
    const point = { x: box.x + box.width / 2, y: box.y + 32 }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    for (const dy of [32, 96, 160, 240]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, y: point.y + dy }] })
    }
    await expect(status).toHaveText('Release to refresh')
    await cdp.send('Input.dispatchTouchEvent', { type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: [] })
  }
  try {
    await pull(true)
    await expect(status).toBeHidden()
    await expect(stage.getByText('Requests 0')).toBeVisible()
    for (const attempt of [1, 2]) {
      await pull()
      await expect(stage.getByText('Requests ' + attempt)).toBeVisible()
      await expect(status).toHaveText('Could not refresh')
      await expect(files).not.toHaveAttribute('data-refreshing')
      await expectCleanAudit(page, { touch: true })
      await setBenchState(page, { scheme: 'dark', dir: 'rtl', motion: 'off' })
    }
    await pull()
    await expect(stage.getByText('Requests 3')).toBeVisible()
    await expect(status).toBeHidden()
    expect((await getInteractionEvents(page)).filter(e => e.kind === 'reject')).toHaveLength(2)
    await page.setViewportSize({ width: 1440, height: 900 })
    await files.focus()
    await page.keyboard.press('End')
    await expect.poll(() => files.evaluate(el => el.scrollTop)).toBeGreaterThan(0)
    await expectCleanAudit(page, { touch: true })
    assertNoErrors()
  } finally {
    await cdp.detach()
  }
})
