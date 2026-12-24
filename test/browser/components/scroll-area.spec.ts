// A failed refresh must release the gesture just as a successful refresh does.
import { expect, test } from 'playwright/test'
import { expectCleanAudit, getInteractionEvents, openBench, setBenchState } from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

test('ScrollArea cancels a pull and recovers from thrown and rejected refreshes', async ({ page, browserName }) => {
  const { stage, assertNoErrors } = await openBench(page, 'scroll-area', { motion: 'premium' })
  const files = stage.getByRole('region', { name: 'Files' })
  const status = files.getByRole('status')
  await test.step('a finger pulls, lets go, cancels and pulls again after a failed refresh', async (step) => {
    step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
    const cdp = await page.context().newCDPSession(page)
    async function pull(cancel = false) {
      const box = (await files.getByText('Report 1', { exact: true }).boundingBox())!
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
      for (const dy of [32, 96, 160, 240]) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, y: point.y + dy }] })
      }
      await expect(status).toHaveText('Release to refresh')
      await cdp.send('Input.dispatchTouchEvent', { type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: [] })
    }
    try {
      await test.step('dragging a nested control never refreshes its list', async () => {
        const zoom = files.getByRole('slider', { name: 'Zoom' })
        const box = (await zoom.boundingBox())!
        const x = box.x + box.width / 2
        const y = box.y + box.height / 2
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
        for (const dy of [32, 96, 160, 240]) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 24, y: y + dy }] })
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await expect(zoom).not.toHaveAttribute('aria-valuenow', '50')
        await expect(stage.getByText('Requests 0')).toBeVisible()
      })
      await pull(true)
      await expect(status).toBeEmpty()
      await expect(stage.getByText('Requests 0')).toBeVisible()
      for (const attempt of [1, 2]) {
        await pull()
        await expect(stage.getByText('Requests ' + attempt)).toBeVisible()
        await expect(status).toHaveText('Could not refresh')
        await expect(status).toBeVisible()
        const notice = (await status.boundingBox())!
        expect(notice.y + notice.height).toBeLessThanOrEqual((await files.getByRole('slider').boundingBox())!.y)
        await expect(files).not.toHaveAttribute('data-refreshing')
        await expectCleanAudit(page, { touch: true })
        await setBenchState(page, { scheme: 'dark', dir: 'rtl', motion: 'off' })
      }
      await pull()
      await expect(stage.getByText('Requests 3')).toBeVisible()
      await expect(status).toBeEmpty()
      expect((await getInteractionEvents(page)).filter(e => e.kind === 'reject')).toHaveLength(2)
    } finally {
      await cdp.detach()
    }
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  // A control reached with Tab where the foot cuts it comes into view with its whole focus ring.
  const archive = files.getByRole('button', { name: 'Open the archive' })
  await files.focus()
  await page.keyboard.press('Tab')
  await archive.evaluate((el) => {
    const area = el.closest('[role="region"]')!
    area.scrollTop += el.getBoundingClientRect().top + el.clientHeight / 2 - area.getBoundingClientRect().bottom
  })
  await page.keyboard.press('Tab')
  const room = await archive.evaluate((el) => {
    const area = el.closest('[role="region"]')!
    const style = getComputedStyle(el)
    return {
      focused: el === document.activeElement,
      foot: area.getBoundingClientRect().top + area.clientTop + area.clientHeight - el.getBoundingClientRect().bottom - parseFloat(style.outlineWidth) - parseFloat(style.outlineOffset),
    }
  })
  expect(room.focused).toBe(true)
  expect(room.foot).toBeGreaterThanOrEqual(0)
  await files.evaluate((el) => el.scrollTo(0, 0))
  await files.focus()
  await page.keyboard.press('End')
  await expect.poll(() => files.evaluate(el => el.scrollTop)).toBeGreaterThan(0)
  await expectCleanAudit(page, { touch: true })
  await test.step('at the edge of a small pad a quiet button and a folding row keep their ring whole and their words on the line', async () => {
    const tight = stage.getByRole('region', { name: 'Tight list' })
    for (const theme of ['base', 'lume']) {
      await setBenchState(page, { theme, scheme: 'light', dir: 'ltr' })
      const line = (await tight.getByText('Three files', { exact: true }).boundingBox())!.x
      for (const name of ['Show all', 'Undo the move', 'Details']) {
        const control = tight.getByRole('button', { name, exact: true })
        await control.focus()
        const at = await control.evaluate((el) => {
          const { outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(el)
          const text = document.createRange()
          text.selectNodeContents(el.querySelector('svg') ?? el)
          const first = el.querySelector('svg')?.getBoundingClientRect() ?? text.getBoundingClientRect()
          return { style: outlineStyle, ring: el.getBoundingClientRect().left - parseFloat(outlineOffset) - parseFloat(outlineWidth) - el.closest('[data-slot="scroll-area"]')!.getBoundingClientRect().left, first: first.left }
        })
        expect(at.style).toBe('solid')
        expect(at.ring, `${theme} ${name}: room for the ring at the start`).toBeGreaterThanOrEqual(0)
        expect(Math.abs(at.first - line), `${theme} ${name}: on the line of the text`).toBeLessThanOrEqual(1.5)
      }
    }
  })
  assertNoErrors()
})
