// @vitest-environment node
// What colorTheme makes from one colour holds every contrast it promises, in both schemes: text 4.5:1 on what it lies
// on, every part of a control 3:1. The colours of the suite's apps and a turn of the wheel, on the default grays and on
// a slate ground. An app does not prove this again: it is the engine's.
import { expect, test } from 'vitest'
import { colorTheme } from '../src/color-theme'
import { paletteTheme } from '../src/palette'
import { contrast, over, presetTone, tokensFor } from '../src/theme-engine'

/** A colour of the wheel at hue h, as #rrggbb (saturated, mid lightness). */
function wheel(h: number): string {
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const v = 0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(v * 255).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

const COLORS = ['#6ed0ff', '#f2b966', '#68ddb8', '#ffa3c8', '#d0b2ff', ...Array.from({ length: 12 }, (_, i) => wheel(i * 30))]
const PRIMARY_FILLS = ['primary', 'accent-hover', 'accent-active'] as const

/** Every pair that must hold, with its ratio and what it needs. */
function pairs(c: Record<string, string>): [string, number, number][] {
  const at = (name: string): string => {
    const value = c[name]
    if (!value) throw Error(`the theme has no ${name}`)
    return value
  }
  const out: [string, number, number][] = []
  const text = (name: string, on: string, under: string) => out.push([name, contrast(on, under), 4.5])
  const part = (name: string, on: string, under: string) => out.push([name, contrast(on, under), 3])
  for (const ground of ['paper', 'paper-2', 'raised', 'sidebar-paper']) {
    const bg = at(ground)
    for (const ink of ['ink', 'ink-soft', 'ink-mute', 'accent', 'success', 'warning', 'destructive', 'info']) text(`${ink} on ${ground}`, at(ink), bg)
    text(`ink-mute on a hovered row of ${ground}`, at('ink-mute'), over(at('selected'), bg, 0.6))
    for (const line of ['input', 'ring', 'primary']) part(`${line} on ${ground}`, at(line), bg)
  }
  text('the text of a chosen row', at('selected-ink'), at('selected'))
  text('the second line of a chosen row', over(at('selected-ink'), at('selected'), 0.8), at('selected'))
  for (const ink of ['ink-soft', 'ink-mute']) text(`${ink} on a chosen row`, at(ink), at('selected'))
  for (const fill of PRIMARY_FILLS) text(`the label on ${fill}`, at('primary-foreground'), at(fill))
  for (const tone of ['success', 'warning', 'destructive', 'info']) {
    text(`the badge ${tone}`, at(tone), at(`${tone}-soft`))
    text(`ink on ${tone}-soft`, at('ink'), at(`${tone}-soft`))
  }
  text('the neutral badge', at('ink'), over(at('ink'), at('paper'), 0.06))
  text('a notice', at('paper'), at('ink'))
  text('the chosen item of a segment', at('ink'), over(at('accent'), at('paper-2'), 0.16))
  for (const line of ['input', 'ring']) part(`${line} on a chosen row`, at(line), at('selected'))
  return out
}

test('a theme from one colour holds 4.5:1 for every text and 3:1 for every part, in both schemes', () => {
  const failed: string[] = []
  for (const color of COLORS) {
    for (const ground of [undefined, '#1a202c']) {
      const theme = colorTheme({ id: 't', label: 'T', color, accentAt: 'scheme', ground })
      for (const scheme of ['dark', 'light'] as const) {
        const colors = tokensFor(theme, scheme, { intensity: 'theme', light: 'theme' }).colors as Record<string, string>
        for (const [name, ratio, needs] of pairs(colors)) {
          if (!(ratio >= needs)) failed.push(`${color} ${ground ?? 'default'} ${scheme}: ${name} ${ratio.toFixed(2)}`)
        }
      }
    }
  }
  const blueClean = paletteTheme({ seed: '#297abc', combo: 'clean' })
  const darkVivid = tokensFor(blueClean, 'dark', presetTone('vivid')).colors
  const label = darkVivid['primary-foreground']
  for (const fill of PRIMARY_FILLS) {
    const color = darkVivid[fill]
    if (!label || !color) throw Error(`Blue Clean dark vivid is missing the label or ${fill}`)
    const ratio = contrast(label, color)
    if (ratio < 4.5) failed.push(`Blue Clean dark vivid: the label on ${fill} ${ratio.toFixed(2)}`)
  }
  expect(failed).toEqual([])
})
