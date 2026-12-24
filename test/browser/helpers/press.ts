import { expect, type Locator } from 'playwright/test'

const fill = (target: Locator) => target.evaluate((el) => getComputedStyle(el).backgroundColor)

/**
 * A row that opens in place answers the finger before it opens: held down, its fill is not the one it has under the
 * pointer. The press ends outside the row, so nothing opens and the state of the bench stays.
 */
export async function expectHeldPress(target: Locator): Promise<void> {
  const page = target.page()
  await target.hover()
  const hovered = await fill(target)
  await page.mouse.down()
  try {
    await expect.poll(() => fill(target), 'fill while held').not.toBe(hovered)
  } finally {
    await page.mouse.move(0, 0)
    await page.mouse.up()
  }
}
