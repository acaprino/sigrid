// What the two engines of the browser suite (Chromium and WebKit, playwright.config.ts) let a test do differently.
import type { BrowserContext } from 'playwright/test'

/**
 * Why a step that moves a finger runs in Chromium only: Playwright moves one through Chromium's own protocol (CDP
 * `Input.dispatchTouchEvent`), and in WebKit it can only tap (`locator.tap`, `page.touchscreen.tap`).
 */
export const FINGER_MOVES_IN_CHROMIUM_ONLY = "moves a finger through Chromium's CDP touch input: Playwright only taps in WebKit"

/**
 * Lets the page read back what it copies. A click writes the clipboard in WebKit without asking, and WebKit knows no
 * `clipboard-write` permission: only Chromium asks for it.
 */
export async function allowClipboard(context: BrowserContext): Promise<void> {
  const chromium = context.browser()?.browserType().name() === 'chromium'
  await context.grantPermissions(chromium ? ['clipboard-read', 'clipboard-write'] : ['clipboard-read'])
}

/**
 * What a ResizeObserver says when it leaves notifications for the next frame. Both engines fire it as an `error` event on
 * the window, but Playwright reports it as an error of the page in WebKit only: a check of errors leaves it out, so that
 * it says the same in both engines.
 */
export const RESIZE_OBSERVER_LOOP = 'ResizeObserver loop completed with undelivered notifications.'
