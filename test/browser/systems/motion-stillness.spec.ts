// System Playwright E2E suite for the stillness of the toolkit: motion is the app's to turn on and the person's to turn
// down, so with `MotionProvider` off, and again with the system's reduced motion, no part of any bench keeps a time to
// move or ease by. Read from the computed style of every element and of its `::before` and `::after`, part by part.
import { expect, test, type Page } from 'playwright/test'
import { BENCH_PARTS } from '../../../showcase/bench/registry'
import { auditPage } from '../../../bin/page-audit.mjs'
import { waitFrames } from '../helpers/component-contract'

type Kept = { mode: 'off' | 'reduced'; what: string }

/**
 * Runs in the page: every element, or pseudo-element, whose computed style keeps a transition or animation time.
 * Passed over: what follows the person's own scroll (a scroll timeline), the fill of a held press (it measures the
 * hold itself, and says so with reduced motion too), the caret CodeMirror draws for its editor, and, with the app's
 * motion off, a part that was given `animated` by itself (its own mark is on it).
 */
function keptTimes(local: boolean): string[] {
  const longest = (list: string) => Math.max(0, ...list.split(',').map((value) => (value.trim().endsWith('ms') ? parseFloat(value) / 1000 : parseFloat(value)) || 0))
  const found = new Set<string>()
  const read = (el: Element, pseudo: '' | '::before' | '::after') => {
    const style = getComputedStyle(el, pseudo || undefined)
    if (pseudo && style.content === 'none') return
    const runs = style.animationName !== 'none' && (style.getPropertyValue('animation-timeline') || 'auto') === 'auto' ? longest(style.animationDuration) : 0
    const eases = longest(style.transitionDuration)
    if (runs <= 0 && eases <= 0) return
    if (pseudo === '::before' && el.matches('[data-slot="button"][data-hold]')) return
    if (el.closest('.cm-cursorLayer')) return
    if (local && el.closest('[data-motion]:not(:root), [data-animated], [data-morph-motion], [data-label-motion], [data-cue-motion]')) return
    const name = el.getAttribute('data-slot') ?? `${el.tagName.toLowerCase()}.${String(el.getAttribute('class') ?? '').split(' ')[0]}`
    found.add(`${name}${pseudo} ${runs > 0 ? `animation ${style.animationName}` : `transition ${style.transitionProperty.split(',')[0]?.trim()}`}`)
  }
  for (const el of document.body.querySelectorAll('*')) {
    read(el, '')
    read(el, '::before')
    read(el, '::after')
  }
  return [...found]
}

async function openPart(page: Page, part: string, motion: 'off' | 'premium') {
  await page.goto(`/test-bench.html?part=${part}&motion=${motion}`)
  await expect(page.locator(`[data-bench-ready="${part}"]`)).toBeVisible()
  await waitFrames(page, 2)
}

test('every bench part stands still with motion off and with reduced motion', async ({ page }) => {
  // Ten times its project's time (300 s in Chromium, 600 s in WebKit): it opens every part of the bench twice.
  test.setTimeout(test.info().project.timeout * 10)
  const kept: Record<string, Kept[]> = {}
  for (const part of Object.keys(BENCH_PARTS)) {
    const found: Kept[] = []
    // The app has not turned motion on, on a system that allows it.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await openPart(page, part, 'off')
    for (const what of await page.evaluate(keptTimes, true)) found.push({ mode: 'off', what })
    // The app turned everything on (Rich), and the system asks for reduced motion.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openPart(page, part, 'premium')
    for (const what of await page.evaluate(keptTimes, false)) found.push({ mode: 'reduced', what })
    if (found.length > 0) kept[part] = found
  }
  expect(kept, 'Parts that keep a transition or animation time although nothing should move').toEqual({})
})

test('the audit names a part that keeps moving under reduced motion, and says so when it could not look', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await openPart(page, 'button', 'premium')
  // A part of an app's own that forgot the system: one eases, one never stops.
  await page.evaluate(() => {
    const style = document.createElement('style')
    style.textContent = '@keyframes own-turn { to { rotate: 360deg } } .own-ease { transition: opacity 300ms } .own-turn { animation: own-turn 1s linear infinite }'
    document.head.append(style)
    for (const name of ['own-ease', 'own-turn']) {
      const part = document.createElement('div')
      part.className = name
      part.textContent = name
      document.querySelector('[data-bench-stage]')?.append(part)
    }
  })
  const audit = () => page.evaluate(auditPage, {})

  // The system allows motion: the rule cannot be judged in this view, and the audit says it was not.
  const allowed = await audit()
  expect(allowed.findings.filter((finding) => finding.rule === 'reduced-motion')).toEqual([])
  expect(allowed.checked).not.toContain('reduced-motion')
  expect(allowed.notChecked.join(' ')).toContain('reduced motion')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await waitFrames(page, 2)
  const reduced = await audit()
  expect(reduced.checked).toContain('reduced-motion')
  const named = reduced.findings.filter((finding) => finding.rule === 'reduced-motion').map((finding) => finding.where)
  expect(named).toHaveLength(2)
  expect(named.join(' ')).toContain('own-ease')
  expect(named.join(' ')).toContain('own-turn')
})
