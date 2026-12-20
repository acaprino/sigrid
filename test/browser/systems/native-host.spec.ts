// System Playwright E2E suite for the native host (`useNativeHost` and `useWindowState` of `@acaprino/sigrid/tauri`,
// and the rules of the toolkit's stylesheet that read their marks): inside a native window the controls keep the
// arrow, pictures and links are not dragged out as ghosts, the page is not magnified with two fingers, a label
// answers the first tap, hover fills stay off on touch, an inactive window has a quiet bar, and macOS's own buttons
// keep their room at the start of the bar (given back in full screen, mirrored in RTL). Leaving the host restores the
// web page. Light, dark, RTL, 390px and `auditPage`.
import { expect, test, type Page } from 'playwright/test'
import { expectCleanAudit, expectNoHorizontalOverflow, openBench, setBenchState, waitFrames } from '../helpers/component-contract'

const style = (page: Page, selector: string, property: string) =>
  page.evaluate(([sel, prop]) => {
    const element = document.querySelector(sel!)
    if (!element) throw new Error(`No element for ${sel}`)
    return getComputedStyle(element).getPropertyValue(prop!)
  }, [selector, property])

const marks = (page: Page) =>
  page.evaluate(() => [...document.documentElement.attributes].map((attribute) => attribute.name).filter((name) => /^data-(native-host|tauri|platform|window-)/.test(name)).sort())

/**
 * The rules that paint under the pointer outside `@media (hover: hover)`: on a touch screen they stay lit after the
 * finger leaves. A forced state of the showcase (`data-force`) and a rule that only clears a fill are not among them.
 */
const stickyHoverRules = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = []
    // A hover rule that repeats the fill its state already has (the copied button stays green) lights nothing new.
    const HOLDS = ['[data-confirm-fill][data-state="copied"]']
    const quiet = (value: string) => value === 'transparent' || value === 'rgba(0, 0, 0, 0)'
    /** A minified `background: 0 0` states no colour and no picture: the initial ones, which are clear. */
    const unset = (value: string) => value === '' || value === 'initial'
    /** A rule that takes a fill away under the pointer leaves nothing lit: every value clear, or a `background` that is. */
    const clears = (rule: CSSStyleRule) => {
      const names = [...rule.style]
      if (names.length === 0) return false
      if (names.every((name) => quiet(rule.style.getPropertyValue(name).trim()))) return true
      return names.every((name) => name.startsWith('background-')) && (quiet(rule.style.backgroundColor) || unset(rule.style.backgroundColor)) && (rule.style.backgroundImage === 'none' || unset(rule.style.backgroundImage))
    }
    /** Splits at the commas (or the spaces) that are outside every bracket. */
    const split = (text: string, at: RegExp) => {
      const parts: string[] = []
      let depth = 0
      let start = 0
      for (let index = 0; index < text.length; index += 1) {
        const char = text[index]!
        if (char === '(' || char === '[') depth += 1
        else if (char === ')' || char === ']') depth -= 1
        else if (depth === 0 && at.test(char)) {
          parts.push(text.slice(start, index))
          start = index + 1
        }
      }
      parts.push(text.slice(start))
      return parts.map((part) => part.trim()).filter(Boolean)
    }
    /** The pointer is on the element the rule styles: not on an ancestor, and not in a `:not()` that excludes it. */
    const ownHover = (selector: string) =>
      // An escaped character belongs to a class name (`.in-\[\.dv-tab\:hover\]`), never to the selector's own syntax.
      split(selector.replace(/\\./g, '_'), /,/).some((part) => {
        const subject = split(part, /[\s>+~]/).at(-1) ?? ''
        let bare = subject
        while (/:not\([^()]*\)/.test(bare)) bare = bare.replace(/:not\([^()]*\)/g, '')
        return bare.includes(':hover')
      })
    const walk = (rules: CSSRuleList, gated: boolean, parent: string) => {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule) walk(rule.cssRules, gated || /hover:\s*hover|pointer:\s*fine/.test(rule.conditionText), parent)
        else if (rule instanceof CSSStyleRule) {
          const selector = rule.selectorText.replaceAll('&', parent)
          if (!gated && ownHover(selector) && !selector.includes('data-force') && !selector.includes('::-webkit-scrollbar') && !HOLDS.some((held) => selector.includes(held)) && !clears(rule)) found.push(selector.slice(0, 160))
          if (rule.cssRules.length > 0) walk(rule.cssRules, gated, selector)
        } else if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules, gated, parent)
      }
    }
    for (const sheet of document.styleSheets) {
      try {
        walk(sheet.cssRules, false, '')
      } catch {
        // A sheet of another origin cannot be read, and is not the toolkit's.
      }
    }
    return found
  })

test('a native window keeps the arrow, holds its pictures and links, and marks its state on the bar', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'native-host')
  const state = stage.getByTestId('native-state')

  await test.step('the host marks the root and the stylesheet answers', async () => {
    expect(await marks(page)).toEqual(['data-native-host', 'data-platform', 'data-tauri'])
    await expect(page.locator('html')).toHaveAttribute('data-platform', 'windows')
    // Controls keep the arrow, also the ones that ask for the hand on a web page; a link in read text keeps it.
    expect(await style(page, 'a[data-slot="media-card"]', 'cursor')).toBe('default')
    expect(await style(page, 'button[data-slot="media-card"]', 'cursor')).toBe('default')
    expect(await style(page, 'label', 'cursor')).toBe('default')
    expect(await style(page, '[data-slot="prose"] a', 'cursor')).toBe('pointer')
    // Nothing leaves under the pointer as a ghost, apart from what is read.
    expect(await style(page, 'a[data-slot="media-card"]', '-webkit-user-drag')).toBe('none')
    expect(await style(page, '[data-slot="picture"] img, img', '-webkit-user-drag')).toBe('none')
    expect(await style(page, '[data-slot="prose"] a', '-webkit-user-drag')).toBe('auto')
    // The page scrolls and is not magnified; a label answers the first tap.
    expect(await style(page, 'html', 'touch-action')).toBe('pan-x pan-y')
    // Playwright's Windows WebKit has no overscroll-behavior property.
    if (await page.evaluate(() => CSS.supports('overscroll-behavior-y', 'none'))) {
      expect(await style(page, 'html', 'overscroll-behavior-y')).toBe('none')
    }
    expect(await style(page, 'label', 'touch-action')).toBe('manipulation')
    // The interface is not selected by dragging; what the person types is. Read through `-webkit-user-select`, which
    // WebKit inherits as Chromium does; its unprefixed `user-select` is not inherited and reads `auto` on a child.
    expect(await style(page, '[data-slot="toolbar-title"]', '-webkit-user-select')).toBe('none')
    expect(await style(page, 'input', '-webkit-user-select')).toBe('text')
  })

  await test.step('a control still acts on a press', async () => {
    await stage.getByRole('button', { name: /Count a press/ }).click()
    await expect(state).toContainText('opened:1')
  })

  await test.step('no fill stays lit after a touch', async () => {
    expect(await stickyHoverRules(page)).toEqual([])
  })

  await test.step('an inactive window has a quiet bar, and takes its ink back with the focus', async () => {
    const active = await style(page, '[data-slot="toolbar-title"]', 'color')
    await stage.getByRole('button', { name: 'Blur the window' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-window-inactive', '')
    await expect(state).toContainText('focused:false')
    const quiet = await style(page, '[data-slot="toolbar-title"]', 'color')
    expect(quiet).not.toBe(active)
    expect(await style(page, '[data-slot="toolbar-brand-name"]', 'color')).toBe(quiet)
    expect(await style(page, '[data-window-control="minimize"]', 'color')).toBe(quiet)
    // Quiet, still readable: the muted ink of the theme, not a faded one.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-ink-mute').trim())).not.toBe('')
    await stage.getByRole('button', { name: 'Focus the window' }).click()
    await expect(page.locator('html')).not.toHaveAttribute('data-window-inactive')
    expect(await style(page, '[data-slot="toolbar-title"]', 'color')).toBe(active)
  })

  await test.step('a maximized window is marked and unmarked', async () => {
    await stage.getByRole('button', { name: 'Toggle maximized' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-window-maximized', '')
    await stage.getByRole('button', { name: 'Toggle maximized' }).click()
    await expect(page.locator('html')).not.toHaveAttribute('data-window-maximized')
  })

  await test.step('macOS keeps the room of its own buttons, gives it back in full screen and mirrors it in RTL', async () => {
    const plain = Number.parseFloat(await style(page, '[data-slot="title-bar"]', 'padding-inline-start'))
    await stage.getByRole('button', { name: 'macos', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('data-window-buttons', 'overlay')
    await expect(stage.locator('[data-slot="window-controls"]')).toHaveCount(0)
    expect(Number.parseFloat(await style(page, '[data-slot="title-bar"]', 'padding-inline-start'))).toBe(plain + 78)
    const brand = stage.locator('[data-slot="toolbar-brand"]')
    const bar = stage.locator('[data-slot="title-bar"]')
    expect((await brand.boundingBox())!.x - (await bar.boundingBox())!.x).toBeGreaterThanOrEqual(78)

    await setBenchState(page, { dir: 'rtl' })
    const barBox = (await bar.boundingBox())!
    const brandBox = (await brand.boundingBox())!
    expect(barBox.x + barBox.width - (brandBox.x + brandBox.width)).toBeGreaterThanOrEqual(78)
    await setBenchState(page, { dir: 'ltr' })

    await stage.getByRole('button', { name: 'Toggle full screen' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-window-fullscreen', '')
    expect(Number.parseFloat(await style(page, '[data-slot="title-bar"]', 'padding-inline-start'))).toBe(plain)
    await stage.getByRole('button', { name: 'Toggle full screen' }).click()
    await stage.getByRole('button', { name: 'windows', exact: true }).click()
    await expect(page.locator('html')).not.toHaveAttribute('data-window-buttons')
  })

  await test.step('the window passes the audit in both schemes', async () => {
    await expectCleanAudit(page)
    await setBenchState(page, { scheme: 'dark' })
    await expectCleanAudit(page)
    await setBenchState(page, { scheme: 'light' })
  })

  await test.step('leaving the host gives the web page back', async () => {
    await stage.getByRole('button', { name: 'Leave the native host' }).click()
    await waitFrames(page, 2)
    expect(await marks(page)).toEqual([])
    expect(await style(page, 'a[data-slot="media-card"]', 'cursor')).toBe('pointer')
    expect(await style(page, 'a[data-slot="media-card"]', '-webkit-user-drag')).toBe('auto')
    expect(await style(page, 'html', 'touch-action')).toBe('auto')
    await stage.getByRole('button', { name: 'Enter the native host' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-native-host', '')
  })

  assertNoErrors()
})

test.describe('the native host on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('a phone has no window to mark, answers the tap and keeps its controls finger sized', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'native-host')

    await test.step('the phone is marked, and nothing of a window is', async () => {
      await stage.getByRole('button', { name: 'android', exact: true }).tap()
      await expect(page.locator('html')).toHaveAttribute('data-platform', 'android')
      expect(await marks(page)).toEqual(['data-native-host', 'data-platform', 'data-tauri'])
      await expect(stage.getByTestId('native-state')).toContainText('platform:android')
    })

    await test.step('the page scrolls and is not magnified, a label answers the first tap, a tap acts once', async () => {
      expect(await style(page, 'html', 'touch-action')).toBe('pan-x pan-y')
      expect(await style(page, 'label', 'touch-action')).toBe('manipulation')
      expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false)
      await stage.getByRole('button', { name: /Count a press/ }).tap()
      await expect(stage.getByTestId('native-state')).toContainText('opened:1')
    })

    await test.step('the phone fits its width and passes the audit in both schemes', async () => {
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page, { touch: true })
      await setBenchState(page, { scheme: 'dark' })
      await waitFrames(page, 2)
      await expectCleanAudit(page, { touch: true })
    })

    assertNoErrors()
  })
})
