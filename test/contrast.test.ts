// @vitest-environment node
// What colorPalette makes from one colour holds every contrast it promises, in both schemes: text 4.5:1 on what it lies
// on, every part of a control 3:1 (WCAG 1.4.3 & 1.4.11). Covers all 4 harmonies, 3 vividness tones, 3 sidebar styles
// (`tenue`, `piena`, `scura`), default / neutral / tinted grounds, and all complete built-in themes.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { COLOR_HARMONIES, colorPalette } from '../src/color-palette'
import { COLORS as USER_MARKS } from '../src/colors'
import { HUE_NAMES, hueFill } from '../src/hues'
import { ownColorAttrs } from '../src/internal/own-color'
import { inkOn } from '../src/primitives/avatar'
import { SIDEBAR_KINDS, type SidebarKind } from '../src/theme-catalog'
import { TONE_PRESETS, apca, contrast, fromHex, over, presetTone, tokensFor } from '../src/theme-engine'
import { THEME_PRESETS, themePresetTone, themeSpec } from '../src/theme-presets'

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
const HARMONY_SLOTS = ['harmony-1', 'harmony-2', 'harmony-3', 'harmony-4'] as const

/** Every pair that must hold, with its ratio and what it needs. */
function pairs(c: Record<string, string>, sidebar: SidebarKind = 'tenue'): [string, number, number][] {
  const at = (name: string): string => {
    const value = c[name]
    if (!value) throw Error(`the theme has no ${name}`)
    return value
  }
  const out: [string, number, number][] = []
  const text = (name: string, on: string, under: string) => out.push([name, contrast(on, under), 4.5])
  const part = (name: string, on: string, under: string) => out.push([name, contrast(on, under), 3])
  const ownSidebar = sidebar === 'piena' || sidebar === 'scura'
  const grounds = ownSidebar ? ['paper', 'paper-2', 'raised', 'overlay', 'popover'] : ['paper', 'paper-2', 'raised', 'overlay', 'popover', 'sidebar-paper']
  for (const ground of grounds) {
    const bg = at(ground)
    for (const ink of ['ink', 'ink-soft', 'ink-mute', 'accent', 'spot-ink', 'success', 'warning', 'destructive', 'info']) text(`${ink} on ${ground}`, at(ink), bg)
    text(`ink-mute on a hovered row of ${ground}`, at('ink-mute'), over(at('selected'), bg, 0.6))
    for (const line of ['ring', 'accent-mark', 'spot-mark', 'control-edge', ...HARMONY_SLOTS]) part(`${line} on ${ground}`, at(line), bg)
  }
  // The edge of a checkbox, radio, switch or slider holds 3:1 on a chosen row too, and the off thumb of a switch
  // (`raised` in light, a ground above; the ink in dark) stands 3:1 on it.
  part('control-edge on a chosen row', at('control-edge'), at('selected'))
  // The mark of the current place holds on its chosen row, on the content and on the bar, and its count reads.
  part('place-mark on a chosen row', at('place-mark'), at('selected'))
  part('sidebar-place-mark on sidebar-selected', at('sidebar-place-mark'), at('sidebar-selected'))
  text('sidebar-place-count-ink on sidebar-place-count', at('sidebar-place-count-ink'), at('sidebar-place-count'))
  text('spot-foreground on spot', at('spot-foreground'), at('spot'))
  part('the off thumb of a switch in dark on control-edge', at('ink'), at('control-edge'))
  for (const ground of ['paper', 'raised']) {
    out.push([`input hairline on ${ground}`, contrast(at('input'), at(ground)), 1.65])
  }
  if (ownSidebar) {
    const bar = at('sidebar-paper')
    out.push(['sidebar-ink on sidebar-paper', contrast(at('sidebar-ink'), bar), 7])
    text('sidebar-mute on sidebar-paper', at('sidebar-mute'), bar)
    text('sidebar-accent on sidebar-paper', at('sidebar-accent'), bar)
    // Inside the bar the focus ring is the bar's own accent (`data-sidebar="own"`, surfaces.css): R8 on the bar and on its chosen row.
    part('the focus ring on sidebar-paper', at('sidebar-accent'), bar)
    part('the focus ring on sidebar-selected', at('sidebar-accent'), at('sidebar-selected'))
    // A ghost button in the bar reads in the bar's ink, at rest and on its 10% hover fill.
    text('sidebar-ink on a hovered control of the bar', at('sidebar-ink'), over(at('sidebar-ink'), bar, 0.1))
    text('sidebar-selected-ink on sidebar-selected', at('sidebar-selected-ink'), at('sidebar-selected'))
    part('sidebar-selected-accent on sidebar-selected', at('sidebar-selected-accent'), at('sidebar-selected'))
    text('sidebar-selected-accent-ink on sidebar-selected-accent', at('sidebar-selected-accent-ink'), at('sidebar-selected-accent'))
    if (sidebar === 'piena') {
      for (let i = 1; i <= USER_MARKS.length; i++) {
        part(`mark-${i} on piena sidebar-paper`, at(`mark-${i}`), bar)
      }
    }
  }
  text('spot-ink on spot-soft', at('spot-ink'), at('spot-soft'))
  for (const fill of ['spot', 'spot-hover', 'spot-active']) text(`label on ${fill}`, at('spot-foreground'), at(fill))
  text('the text of a chosen row', at('selected-ink'), at('selected'))
  text('the second line of a chosen row', over(at('selected-ink'), at('selected'), 0.8), at('selected'))
  text('accent text on a chosen row', at('accent'), at('selected'))
  for (const ink of ['ink-soft', 'ink-mute']) text(`${ink} on a chosen row`, at(ink), at('selected'))
  for (const fill of PRIMARY_FILLS) text(`the label on ${fill}`, at('primary-foreground'), at(fill))
  for (const tone of ['success', 'warning', 'destructive', 'info']) {
    text(`the badge ${tone}`, at(tone), at(`${tone}-soft`))
    text(`ink on ${tone}-soft`, at('ink'), at(`${tone}-soft`))
  }
  text('the neutral badge', at('ink'), over(at('ink'), at('paper'), 0.06))
  text('a notice', at('paper'), at('ink'))
  text('the chosen item of a segment', at('ink'), over(at('accent'), at('paper-2'), 0.16))
  part('ring on a chosen row', at('ring'), at('selected'))
  return out
}

test('a theme from one colour holds 4.5:1 for every text and 3:1 for every part, in both schemes', () => {
  const failed: string[] = []
  for (const color of COLORS) {
    for (const ground of [undefined, 'neutral', '#1a202c'] as const) {
      const theme = colorPalette({ id: 't', label: 'T', color, accentAt: 'scheme', ground })
      for (const scheme of ['dark', 'light'] as const) {
        const colors = tokensFor(theme, scheme, { intensity: 'theme', light: 'theme' }).colors as Record<string, string>
        for (const [name, ratio, needs] of pairs(colors)) {
          if (!(ratio >= needs)) failed.push(`${color} ${ground ?? 'default'} ${scheme}: ${name} ${ratio.toFixed(2)}`)
        }
      }
    }
  }
  const blueClean = colorPalette({ id: 'blue-clean', label: 'Blue Clean', color: '#297abc' })
  const darkVivid = tokensFor(blueClean, 'dark', presetTone('vivid')).colors
  const label = darkVivid['primary-foreground']
  for (const fill of PRIMARY_FILLS) {
    const color = darkVivid[fill]
    if (!label || !color) throw Error(`Blue Clean dark vivid is missing the label or ${fill}`)
    const ratio = contrast(label, color)
    if (ratio < 4.5) failed.push(`Blue Clean dark vivid: the label on ${fill} ${ratio.toFixed(2)}`)
  }
  for (const hue of HUE_NAMES) {
    for (const preset of TONE_PRESETS) {
      for (const scheme of ['light', 'dark'] as const) {
        const made = hueFill(hue, preset, scheme)
        for (const [stateName, bg] of [['fill', made.fill], ['hover', made.hover], ['active', made.active]] as const) {
          const ratio = contrast(made.on, bg)
          if (ratio < 4.5) failed.push(`hueFill ${hue} ${preset} ${scheme} ${stateName}: ${ratio.toFixed(2)}`)
        }
      }
    }
  }
  const givenStyle = ownColorAttrs('#22c55e').style as Record<string, string>
  expect(contrast(givenStyle['--own-given-on-l']!, givenStyle['--own-given-fill-l']!)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(givenStyle['--own-given-on-d']!, givenStyle['--own-given-fill-d']!)).toBeGreaterThanOrEqual(4.5)
  expect(inkOn('#7b68ee')).toBe('#ffffff')
  expect(failed).toEqual([])
})

test('all four harmonies, three vividness tones, and three sidebar styles hold WCAG 1.4.3 and 1.4.11 contrast in light and dark', () => {
  const failed: string[] = []
  const sample = ['#00857a', '#3f6dd7', '#c2452d', '#8a5a12', '#2e7d4f', '#b8326a']
  for (const color of sample) {
    for (const harmony of COLOR_HARMONIES) {
      for (const sidebar of SIDEBAR_KINDS) {
        const theme = colorPalette({ id: 'h', label: 'H', color, harmony, sidebar })
        for (const preset of TONE_PRESETS) {
          const tone = presetTone(preset)
          for (const scheme of ['light', 'dark'] as const) {
            const colors = tokensFor(theme, scheme, tone).colors as Record<string, string>
            for (const [name, ratio, needs] of pairs(colors, sidebar)) {
              if (!(ratio >= needs)) failed.push(`${color} ${harmony} ${sidebar} ${preset} ${scheme}: ${name} ${ratio.toFixed(2)}`)
            }
          }
        }
      }
    }
  }
  // Every complete generic theme changes the surface ladder and dials, never the contrast floors: every pair holds
  // with its own default seed, a teal hue, a near-black and a pale brand colour.
  for (const preset of THEME_PRESETS) {
    for (const color of [undefined, '#00857a', '#18181b', '#f2c94c', '#6d28d9'] as const) {
      const theme = themeSpec({ theme: preset, color })
      for (const scheme of ['light', 'dark'] as const) {
        const colors = tokensFor(theme, scheme, themePresetTone(preset)).colors as Record<string, string>
        for (const [name, ratio, needs] of pairs(colors, theme.sidebar)) {
          if (!(ratio >= needs)) failed.push(`theme ${preset.id} ${color ?? 'default'} ${scheme}: ${name} ${ratio.toFixed(2)}`)
        }
      }
    }
  }
  expect(failed).toEqual([])
})

test('dark mode holds APCA readability/graphic floors and keeps selection surface chroma restrained', () => {
  for (const preset of THEME_PRESETS) {
    const theme = themeSpec({ theme: preset })
    const tone = themePresetTone(preset)
    const dark = tokensFor(theme, 'dark', tone).colors
    const light = tokensFor(theme, 'light', tone).colors
    expect(apca(dark['ink-mute']!, dark['raised']!), `${preset.id} dark ink-mute on raised`).toBeGreaterThanOrEqual(60)
    expect(apca(dark['accent-mark']!, dark['raised']!), `${preset.id} dark accent-mark on raised`).toBeGreaterThanOrEqual(34)
    if (theme.controls === 'strong') {
      expect(apca(dark['input']!, dark['raised']!), `${preset.id} dark strong input on raised`).toBeGreaterThanOrEqual(30)
    }
    expect(fromHex(dark['selected']!).C, `${preset.id} dark selected chroma`).toBeLessThanOrEqual(0.025)
    expect(fromHex(light['selected']!).C, `${preset.id} light selected chroma`).toBeLessThanOrEqual(0.025)
  }
})

test('the highlighted row of a floating list in dark is seen on its card, and its words read on it and while pressed', () => {
  // The shares of the ink the stylesheets state, in the base and on a tinted menu. The base palette is read in the browser.
  const styles = ['base', 'surfaces'].map((file) => readFileSync(new URL(`../src/styles/theme/${file}.css`, import.meta.url), 'utf8'))
  const share = (name: string) => styles.map((css) => Number(new RegExp(`--${name}: .*var\\(--(?:own-dark|_td), color-mix\\(in srgb, var\\(--color-ink\\) (\\d+)%`).exec(css)?.[1]) / 100)
  const [inkHighlight, tintedHighlight] = share('list-highlight') as [number, number]
  const [inkPress, tintedPress] = share('list-press') as [number, number]
  expect([tintedHighlight, tintedPress]).toEqual([inkHighlight, inkPress])
  const failed: string[] = []
  const looks = [
    ...THEME_PRESETS.map((preset) => ({ name: preset.id as string, colors: tokensFor(themeSpec({ theme: preset }), 'dark', themePresetTone(preset)).colors })),
    ...COLORS.flatMap((color) => TONE_PRESETS.map((tone) => ({ name: `${color} ${tone}`, colors: tokensFor(colorPalette({ id: 't', label: 'T', color }), 'dark', presetTone(tone)).colors }))),
  ]
  for (const { name, colors } of looks) {
    // Menus and lists lie on `popover`, the command palette on `overlay`.
    for (const ground of ['popover', 'overlay'] as const) {
      const card = colors[ground]!
      const highlight = over(colors.ink!, card, inkHighlight)
      const press = over(colors.ink!, card, inkPress)
      const shown = contrast(highlight, card)
      if (shown < 1.12) failed.push(`${name}: the highlighted row on ${ground} ${shown.toFixed(3)}`)
      for (const [state, fill] of [['highlighted', highlight], ['pressed', press]] as const) {
        const mute = contrast(colors['ink-mute']!, fill)
        if (mute < 4.5) failed.push(`${name}: ink-mute on a ${state} row of ${ground} ${mute.toFixed(2)}`)
      }
      const chosen = contrast(colors['selected-ink']!, press)
      if (chosen < 4.5) failed.push(`${name}: the words of a pressed row of ${ground} ${chosen.toFixed(2)}`)
    }
  }
  expect(failed).toEqual([])
})
