import { spawnSync } from 'node:child_process'
import * as React from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import {
  COLOR_HARMONIES,
  CONTROL_PALETTE_ROLES,
  DEFAULT_COLOR_HARMONY,
  DEFAULT_TONE_INTENSITY,
  PALETTE_ROLES,
  TONE_PRESETS,
  accentSuggestions,
  apca,
  applyTheme,
  colorPalette,
  contrast,
  copyTheme,
  fromHex,
  harmonyColors,
  labelReads,
  normalizeTint,
  presetTone,
  spotOf,
  themeSpec,
  themeVariables,
  tintAttrs,
  tokensFor,
  tonePresetOf,
  type ColorHarmony,
  type ThemeTone,
} from '../src'
import { BaseColorChoice, ColorMatch, ThemeGallery } from '../src/assemblies'
import { chartSeriesColors, chartSeriesStyle, heatmapColors } from '../src/chart'
import { AppShell, Menubar, NavItem, Sidebar, SidebarGroup, TitleBar } from '../src/layout'
import {
  Badge,
  Button,
  Card,
  Dot,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  Icon,
  Select,
  type SelectOption,
} from '../src/primitives'
import { ColorPicker } from '../src/components'
import { root } from './helpers'

const huesApart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

afterEach(() => {
  for (const attr of ['data-theme', 'data-scheme', 'data-sidebar', 'data-harmony', 'style']) {
    document.documentElement.removeAttribute(attr)
  }
})

test('harmonyColors returns 1, 2, 3 and 4 colours for monochromatic, complementary, analogous and tetradic', () => {
  expect(harmonyColors('#00857a', 'monochromatic')).toHaveLength(1)
  expect(harmonyColors('#00857a', 'complementary')).toHaveLength(2)
  expect(harmonyColors('#00857a', 'analogous')).toHaveLength(3)
  expect(harmonyColors('#00857a', 'tetradic')).toHaveLength(4)
  expect(spotOf({ color: '#00857a', harmony: 'monochromatic' })).toBeUndefined()
  expect(spotOf({ color: '#00857a', harmony: 'complementary' })).toMatch(/^#[0-9a-f]{6}$/)
  expect(spotOf({ color: '#00857a', spot: '#ff8a00' })).toBe('#ff8a00')
  expect(spotOf({ color: '#00857a', spot: null })).toBeUndefined()
  const red = '#dc4c3e'
  const suggestions = accentSuggestions(red)
  expect(suggestions.find((choice) => choice.harmony === 'mono')).toBeDefined()
  for (const choice of suggestions) {
    expect(choice.moved).toBe(false)
    expect(huesApart(fromHex(choice.color).h, fromHex(red).h + choice.turn)).toBeLessThan(2)
  }
  const wheel = harmonyColors(red, 'tetradic')
  wheel.forEach((color, i) => expect(huesApart(fromHex(color).h, fromHex(red).h + i * 90)).toBeLessThan(2))
})

test('each harmony assigns 4-layer roles cleanly while keeping primary and accent-mark on brand hue H', () => {
  const base = colorPalette({ id: 'app', label: 'App', color: '#00857a' })
  const mono = tokensFor({ ...base, harmony: 'monochromatic' }, 'light', presetTone('balanced'))
  const comp = tokensFor({ ...base, harmony: 'complementary' }, 'light', presetTone('balanced'))
  const analog = tokensFor({ ...base, harmony: 'analogous' }, 'light', presetTone('balanced'))
  const tetrad = tokensFor({ ...base, harmony: 'tetradic' }, 'light', presetTone('balanced'))

  // Primary controls (CTA + accent-mark) ALWAYS stay on brand hue H across all four harmonies
  const brandHue = fromHex(mono.colors['primary']!).h
  for (const tokens of [mono, comp, analog, tetrad]) {
    expect(huesApart(fromHex(tokens.colors['primary']!).h, brandHue)).toBeLessThan(4)
    expect(huesApart(fromHex(tokens.colors['accent-mark']!).h, brandHue)).toBeLessThan(4)
    expect(tokens.colors['harmony-1']).toBe(tokens.colors['accent-mark'])
  }

  // Monochromatic: spot and selection mirror brand hue H
  expect(mono.attributes['data-harmony']).toBe('monochromatic')
  expect(mono.colors['spot']).toBe(mono.colors['primary'])
  expect(mono.colors['spot-ink']).toBe(mono.colors['accent'])
  expect(huesApart(fromHex(mono.colors['selected-ink']!).h, brandHue)).toBeLessThan(6)

  // Complementary: primary and secondary (selected) stay on H; H + 180° is reserved for spot and harmony-2
  expect(comp.attributes['data-harmony']).toBe('complementary')
  expect(huesApart(fromHex(comp.colors['selected-ink']!).h, brandHue)).toBeLessThan(6)
  expect(comp.colors['accent-mark']).toBe(mono.colors['accent-mark'])
  expect(comp.colors['spot']).not.toBe(comp.colors['primary'])
  expect(huesApart(fromHex(comp.colors['spot']!).h, brandHue + 180)).toBeLessThan(2)
  expect(huesApart(fromHex(comp.colors['harmony-2']!).h, brandHue)).toBeGreaterThan(90)
  // Both reds and red-oranges keep the chosen hue in the controls, selection and charts.
  for (const scheme of ['light', 'dark'] as const) {
    for (const color of ['#e61e32', '#dc4c3e', '#e95312']) {
      const palette = colorPalette({ id: 'brand', label: 'Brand', color, harmony: 'complementary' })
      const red = tokensFor(palette, scheme).colors
      for (const role of ['primary', 'accent', 'accent-mark', 'ring', 'selected-ink', 'harmony-1']) {
        expect(huesApart(fromHex(red[role]!).h, fromHex(color).h), `${color} ${scheme} ${role}`).toBeLessThan(3)
      }
      expect(huesApart(fromHex(red.spot!).h, fromHex(color).h + 180)).toBeLessThan(2)
      expect(red.destructive).toBe(tokensFor(base, scheme).colors.destructive)
    }
  }
  expect(tokensFor({ ...base, primaryFill: '#d33322' }, 'light').colors.primary).toBe('#d33322')

  // Calm ADHD-first defaults: monochromatic harmony, Balanced tone, pure neutral ground
  expect(DEFAULT_COLOR_HARMONY).toBe('monochromatic')
  expect(DEFAULT_TONE_INTENSITY).toBe('theme')
  expect(fromHex(mono.colors['paper']!).C).toBeLessThan(0.001)
  expect(mono.attributes['data-tone']).toBe('balanced')

  // Analogous: primary and selection stay on H; harmony-2 takes H + 30°, spot / harmony-3 takes H - 30°
  expect(analog.attributes['data-harmony']).toBe('analogous')
  expect(huesApart(fromHex(analog.colors['primary']!).h, fromHex(analog.colors['selected-ink']!).h)).toBeLessThan(6)
  expect(huesApart(fromHex(analog.colors['primary']!).h, fromHex(analog.colors['harmony-2']!).h)).toBeGreaterThan(15)
  expect(huesApart(fromHex(analog.colors['primary']!).h, fromHex(analog.colors['spot']!).h)).toBeGreaterThan(15)
  expect(huesApart(fromHex(analog.colors['harmony-2']!).h, fromHex(analog.colors['spot']!).h)).toBeGreaterThan(35)

  // Tetradic: four distinct hues spaced a quarter turn apart, even when a derived hue is red.
  expect(tetrad.attributes['data-harmony']).toBe('tetradic')
  expect(huesApart(fromHex(tetrad.colors['primary']!).h, fromHex(tetrad.colors['selected-ink']!).h)).toBeLessThan(6)
  const violetTet = tokensFor(colorPalette({ id: 'v', label: 'V', color: '#7d5cc7', harmony: 'tetradic' }), 'light')
  expect(huesApart(fromHex(violetTet.colors['harmony-2']!).h, fromHex('#7d5cc7').h + 90)).toBeLessThan(2)
  const pienaLight = tokensFor({ ...base, sidebar: 'piena' }, 'light')
  expect(pienaLight.colors['sidebar-selected']).not.toBe(pienaLight.colors['primary'])
  const tetradHues = [
    fromHex(tetrad.colors['harmony-1']!).h,
    fromHex(tetrad.colors['harmony-2']!).h,
    fromHex(tetrad.colors['harmony-3']!).h,
    fromHex(tetrad.colors['harmony-4']!).h,
  ]
  for (let i = 0; i < tetradHues.length; i++) {
    for (let j = i + 1; j < tetradHues.length; j++) {
      expect(huesApart(tetradHues[i]!, tetradHues[j]!)).toBeGreaterThan(45)
    }
  }

  // Runtime applyTheme + copyTheme propagate data-harmony, data-sidebar, sidebar/ground overrides and --color-harmony-1..4
  const source = document.createElement('div')
  const target = document.createElement('div')
  applyTheme(source, { theme: base, scheme: 'dark', harmony: 'tetradic', sidebar: 'piena', ground: 'neutral', tone: presetTone('vivid') })
  expect(source.getAttribute('data-harmony')).toBe('tetradic')
  expect(source.getAttribute('data-tone')).toBe('vivid')
  expect(source.getAttribute('data-sidebar')).toBe('own')
  expect(source.style.getPropertyValue('--color-harmony-4')).toBe(
    themeVariables({ theme: base, scheme: 'dark', harmony: 'tetradic', sidebar: 'piena', ground: 'neutral', tone: presetTone('vivid') })['--color-harmony-4'],
  )
  copyTheme(source, target)
  expect(target.getAttribute('data-harmony')).toBe('tetradic')
  expect(target.getAttribute('data-tone')).toBe('vivid')
  expect(target.getAttribute('data-sidebar')).toBe('own')
  expect(target.getAttribute('data-material')).toBe('glass')
  expect(target.getAttribute('data-float')).toBe('glass')
  expect(target.style.getPropertyValue('--glass-ground')).not.toBe('')
  expect(target.style.getPropertyValue('--color-harmony-4')).toBe(source.style.getPropertyValue('--color-harmony-4'))

  // Explicit material: 'solid' removes glass attributes and variables cleanly; 'clear' writes data-material="clear"
  applyTheme(source, { theme: { ...base, material: 'solid' }, scheme: 'dark' })
  expect(source.getAttribute('data-material')).toBeNull()
  expect(source.getAttribute('data-float')).toBeNull()
  expect(source.style.getPropertyValue('--glass-ground')).toBe('')
  applyTheme(source, { theme: { ...base, material: 'clear' }, scheme: 'dark' })
  expect(source.getAttribute('data-material')).toBe('clear')
})

test('explicit harmony overrides legacy theme.second in monochromatic and complementary modes', () => {
  const soft = {
    id: 'soft-legacy',
    label: 'Soft legacy',
    hue: 245,
    chroma: 0.01,
    accent: [0.16, 245] as const,
    second: [0.14, 165] as const,
    sidebar: 'tenue' as const,
    palette: 'crisp' as const,
  }
  const primaryHue = soft.accent[1]
  const legacySecondHue = soft.second[1]
  expect(huesApart(primaryHue, legacySecondHue)).toBeGreaterThan(20)

  // Explicit harmony governs selection (`--color-selected` / `--color-selected-ink`) in both schemes
  for (const mode of ['complementary', 'monochromatic'] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      const vars = themeVariables({ theme: soft, scheme, harmony: mode })
      expect(huesApart(fromHex(vars['--color-selected']!).h, primaryHue)).toBeLessThan(6)
      expect(huesApart(fromHex(vars['--color-selected-ink']!).h, primaryHue)).toBeLessThan(6)
    }
  }

  // Same for curated `surfaces` themes carrying a legacy `second`
  const withSurfaces = { ...colorPalette({ id: 'curated', label: 'Curated', color: '#7a42c2' }), second: soft.second }
  const surfVars = themeVariables({ theme: withSurfaces, scheme: 'light', harmony: 'complementary' })
  expect(huesApart(fromHex(surfVars['--color-selected-ink']!).h, fromHex(surfVars['--color-primary']!).h)).toBeLessThan(6)

  // Without an explicit harmony, legacy `second` keeps backwards-compatible behaviour
  const legacy = tokensFor(soft, 'light')
  expect(huesApart(fromHex(legacy.colors['selected-ink']!).h, legacySecondHue)).toBeLessThan(6)
})

test('surfaces themes compute distinct dark sidebars for tenue, piena and scura, and converge with ThemePick overrides', () => {
  const base = colorPalette({ id: 'app', label: 'App', color: '#00857a' })
  const tenueDark = tokensFor({ ...base, sidebar: 'tenue' }, 'dark', presetTone('balanced'))
  const pienaDark = tokensFor({ ...base, sidebar: 'piena' }, 'dark', presetTone('balanced'))
  const scuraDark = tokensFor({ ...base, sidebar: 'scura' }, 'dark', presetTone('balanced'))

  expect(tenueDark.attributes['data-sidebar']).toBe('shared')
  expect(pienaDark.attributes['data-sidebar']).toBe('own')
  expect(scuraDark.attributes['data-sidebar']).toBe('own')
  // Solid (`piena`) in dark must NOT fall back to `tenue` and must keep brand tint distinct from neutral `scura`
  expect(pienaDark.colors['sidebar-paper']).not.toBe(tenueDark.colors['sidebar-paper'])
  expect(pienaDark.colors['sidebar-paper']).not.toBe(scuraDark.colors['sidebar-paper'])
  expect(fromHex(pienaDark.colors['sidebar-paper']!).C).toBeGreaterThan(fromHex(scuraDark.colors['sidebar-paper']!).C)

  // Presets and custom themes converge through ThemePick sidebar and ground overrides
  const preset = colorPalette({ id: 'blue-preset', label: 'Blue Preset', color: '#297abc', ground: '#297abc' })
  const presetScura = themeVariables({ theme: preset, scheme: 'light', sidebar: 'scura', ground: 'neutral' })
  const presetTenue = themeVariables({ theme: preset, scheme: 'light', sidebar: 'tenue' })
  expect(presetScura['--color-sidebar-paper']).not.toBe(presetTenue['--color-sidebar-paper'])
  expect(fromHex(presetScura['--color-paper']!).C).toBeLessThan(0.001)
})

test('charts consume resolved harmony slots and add WCAG 1.4.1 dashes, shapes and fill patterns in mono and comp', () => {
  const fourSeries = [{}, {}, {}, {}]
  expect(chartSeriesColors(fourSeries, 'light', 'vivid', '#00857a', 'monochromatic').slice(0, 2)).toEqual([
    'var(--color-harmony-1)',
    'var(--color-harmony-2)',
  ])
  expect(chartSeriesColors(fourSeries, 'light', 'vivid', '#00857a', 'complementary').slice(0, 2)).toEqual([
    'var(--color-harmony-1)',
    'var(--color-harmony-2)',
  ])
  expect(chartSeriesColors(fourSeries, 'light', 'vivid', '#00857a', 'analogous').slice(0, 3)).toEqual([
    'var(--color-harmony-1)',
    'var(--color-harmony-2)',
    'var(--color-harmony-3)',
  ])
  expect(chartSeriesColors(fourSeries, 'light', 'vivid', '#00857a', 'tetradic')).toEqual([
    'var(--color-harmony-1)',
    'var(--color-harmony-2)',
    'var(--color-harmony-3)',
    'var(--color-harmony-4)',
  ])

  // Mono and complementary distinguish multiple series via dash, shape and bar/slice pattern (WCAG 1.4.1)
  const compStyles = fourSeries.map((s, i) => chartSeriesStyle(s, i, fourSeries.length, 'complementary'))
  expect(compStyles.map((s) => s.shape)).toEqual(['circle', 'square', 'diamond', 'triangle'])
  expect(compStyles.map((s) => s.pattern)).toEqual(['solid', 'diagonal', 'dots', 'cross'])
  expect(compStyles[0]!.dash).toBeUndefined()
  expect(compStyles[1]!.dash).toBe('6 4')
  expect(compStyles[2]!.dash).toBe('2 3')
  // Explicit `dashed: false` stays solid even in monochromatic
  expect(chartSeriesStyle({ dashed: false }, 1, 2, 'monochromatic').dash).toBeUndefined()
  // Tetradic keeps solid lines and circles unless a series explicitly asks for `dashed: true`
  expect(chartSeriesStyle({}, 1, 4, 'tetradic')).toEqual({ shape: 'circle', pattern: 'solid' })

  // Heatmap remains a monotonic single-hue intensity scale
  const heat = heatmapColors('teal', 'light', 'vivid')
  expect(heat).toHaveLength(4)
  const heatL = heat.map((hex) => fromHex(hex).L)
  expect(heatL[0]!).toBeGreaterThan(heatL[1]!)
  expect(heatL[1]!).toBeGreaterThan(heatL[2]!)
  expect(heatL[2]!).toBeGreaterThan(heatL[3]!)
})

test('vividness tones (calm, balanced, vivid) scale spot chroma without changing its hue', () => {
  const theme = colorPalette({ id: 'app', label: 'App', color: '#00857a', spot: '#297abc' })
  const byPreset = Object.fromEntries(
    TONE_PRESETS.map((preset) => [preset, tokensFor(theme, 'light', presetTone(preset)).colors['spot']!]),
  ) as Record<(typeof TONE_PRESETS)[number], string>

  const calm = fromHex(byPreset.calm)
  const balanced = fromHex(byPreset.balanced)
  const vivid = fromHex(byPreset.vivid)

  // Same hue across all three brightness/vividness levels
  expect(huesApart(calm.h, balanced.h)).toBeLessThan(6)
  expect(huesApart(balanced.h, vivid.h)).toBeLessThan(6)
  // Calm is visibly less saturated than balanced, and vivid is more intense than calm
  expect(calm.C).toBeLessThan(balanced.C)
  expect(vivid.C).toBeGreaterThan(calm.C)
  expect(byPreset.calm).not.toBe(byPreset.balanced)
  expect(byPreset.balanced).not.toBe(byPreset.vivid)

  // Calm uses `soft` (0.70) while keeping legacy `faded` mapped to `calm`, avoids chalky L-lift in light, and keeps Focus dark chromatic
  expect(presetTone('calm')).toEqual({ intensity: 'soft', light: 'theme' })
  expect(tonePresetOf({ intensity: 'faded', light: 'theme' })).toBe('calm')
  const calmPrimary = fromHex(tokensFor(theme, 'light', presetTone('calm')).colors['primary']!)
  const balancedPrimary = fromHex(tokensFor(theme, 'light', presetTone('balanced')).colors['primary']!)
  expect(calmPrimary.C).toBeLessThan(balancedPrimary.C)
  expect(calmPrimary.L).toBeLessThanOrEqual(balancedPrimary.L + 0.02)
  const ashfallDarkCalm = fromHex(tokensFor(themeSpec({ theme: 'ashfall' }), 'dark', presetTone('calm')).colors['primary']!)
  expect(ashfallDarkCalm.C).toBeGreaterThan(0.04)
})

test('ColorMatch lets a user switch harmony, spot, and vividness tone presets without exposing ad-hoc sidebar or surface-tint controls', async () => {
  const onColor = vi.fn()
  const onHarmony = vi.fn()
  const onSpot = vi.fn()
  const onTone = vi.fn()
  // onTone declared above

  function Harness() {
    const [harmony, setHarmony] = React.useState<ColorHarmony>('complementary')
    const [spot, setSpot] = React.useState<string | null | undefined>(undefined)
    const [tone, setTone] = React.useState<ThemeTone | null>(presetTone('balanced'))
    // tone state declared above
    return (
      <ColorMatch
        colors={[
          { color: '#00857a', label: 'Teal' },
          { color: '#3f6dd7', label: 'Blue' },
        ]}
        color="#00857a"
        harmony={harmony}
        // spot passed once
        spot={spot}
        tone={tone}
        scheme="light"
        onColor={onColor}
        onHarmony={(next) => { setHarmony(next); onHarmony(next) }}
        onSpot={(next) => { setSpot(next); onSpot(next) }}
        onTone={(next) => { setTone(next); onTone(next) }}
        // onTone passed once
        text={{
          color: 'Theme colour',
          harmony: 'Harmony',
          spot: 'Spot colour',
          auto: 'Auto',
          own: 'Your own colour',
          none: 'None',
          tone: 'Tone',
          harmonies: { monochromatic: 'Monochromatic', complementary: 'Complementary', analogous: 'Analogous', tetradic: 'Tetradic' },
          tones: { calm: 'Calm', balanced: 'Balanced', vivid: 'Vivid' },
          sample: { action: 'Save', chosen: 'Today', row: 'Upcoming', due: 'Due now', running: 'Running' },
        }}
      />
    )
  }

  render(<Harness />)

  // Harmony group has all 4 harmonies and switches cleanly
  const harmonyGroup = screen.getByRole('radiogroup', { name: 'Harmony' })
  for (const label of ['Monochromatic', 'Complementary', 'Analogous', 'Tetradic']) {
    expect(within(harmonyGroup).getByRole('radio', { name: label })).toBeTruthy()
  }
  const tetradic = within(harmonyGroup).getByRole('radio', { name: 'Tetradic' })
  fireEvent.click(tetradic)
  expect(onHarmony).toHaveBeenCalledWith('tetradic')
  expect(tetradic.getAttribute('aria-checked')).toBe('true')

  // Spot group exposes Auto, None, and Sigrid's ColorPicker (no quiet/balanced/loud)
  const spotGroup = screen.getByRole('radiogroup', { name: 'Spot colour' })
  expect(within(spotGroup).queryByRole('radio', { name: 'Quiet' })).toBeNull()
  expect(within(spotGroup).queryByRole('radio', { name: 'Loud' })).toBeNull()
  fireEvent.click(within(spotGroup).getByRole('radio', { name: 'None' }))
  expect(onSpot).toHaveBeenCalledWith(null)
  fireEvent.click(screen.getByRole('button', { name: 'Spot colour: Your own colour' }))
  const orangeSwatch = await screen.findByRole('button', { name: 'Orange' })
  fireEvent.click(orangeSwatch)
  await waitFor(() => expect(onSpot).toHaveBeenCalledWith('#e8772e'))
  // ColorPicker sits outside the radiogroup and the Auto radio stays Tab-reachable while a custom spot is active
  expect(within(spotGroup).queryByRole('button', { name: 'Spot colour: Your own colour' })).toBeNull()
  expect(within(spotGroup).getByRole('radio', { name: 'Auto' }).getAttribute('tabindex')).toBe('0')
  fireEvent.click(within(spotGroup).getByRole('radio', { name: 'Auto' }))
  expect(onSpot).toHaveBeenCalledWith(undefined)

  // Zero ad-hoc Sidebar, Surface tint, or global palette gradation sliders are rendered
  expect(screen.queryByRole('radiogroup', { name: 'Sidebar' })).toBeNull()
  expect(screen.queryByRole('radiogroup', { name: 'Surface tint' })).toBeNull()
  expect(screen.queryByRole('slider', { name: 'Gradation' })).toBeNull()

  // Tone group exposes Calm, Balanced (default -> null), Vivid
  const toneGroup = screen.getByRole('radiogroup', { name: 'Tone' })
  const vivid = within(toneGroup).getByRole('radio', { name: 'Vivid' })
  fireEvent.click(vivid)
  expect(onTone).toHaveBeenCalledWith(presetTone('vivid'))
  expect(vivid.getAttribute('aria-checked')).toBe('true')
  const balanced = within(toneGroup).getByRole('radio', { name: 'Balanced' })
  fireEvent.click(balanced)
  expect(onTone).toHaveBeenLastCalledWith(null)
  expect(balanced.getAttribute('aria-checked')).toBe('true')
})

test('component tint and control palette roles respect active Palette & Harmony, reject raw hex fills, and guarantee contrast', () => {
  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(normalizeTint('#ff00aa' as never)).toBeNull()
  expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid tint'))
  warnSpy.mockRestore()

  expect(normalizeTint('classic')).toEqual({ mode: 'classic', role: 'surface', shade: 'classic', grade: 0, saturation: 100 })
  expect(normalizeTint('glass')).toEqual({ mode: 'toned', role: 'surface', material: 'glass', grade: 0, saturation: 100, shade: 'classic' })
  expect(tintAttrs('frosted')['data-tint-material']).toBe('frosted')
  expect(normalizeTint('lighter')).toMatchObject({ mode: 'toned', role: 'surface', shade: 'lighter', grade: 42 })
  expect(normalizeTint('subtle')).toMatchObject({ mode: 'toned', role: 'surface', shade: 'lighter', grade: 42 })
  expect(normalizeTint('soft')).toMatchObject({ mode: 'toned', role: 'primary', shade: 'soft', grade: -16 })
  expect(normalizeTint('darker')).toMatchObject({ mode: 'toned', role: 'surface', shade: 'darker', grade: -76 })
  expect(normalizeTint('deep')).toMatchObject({ mode: 'toned', role: 'surface', shade: 'darker', grade: -76 })
  expect(normalizeTint('spot')).toEqual({ mode: 'toned', role: 'spot', shade: 'classic', grade: 0, saturation: 100 })
  expect(normalizeTint({ role: 'harmony-2', grade: -140, saturation: 260 })).toEqual({
    mode: 'toned',
    role: 'harmony-2',
    shade: 'darker',
    grade: -100,
    saturation: 200,
  })
  // Increasing saturation alone defaults role to 'primary' so saturating a sidebar/menu uses the active palette hue
  expect(normalizeTint({ saturation: 150 })).toMatchObject({ mode: 'toned', role: 'primary', saturation: 150 })

  const classicAttrs = tintAttrs('classic', { region: 'sidebar' })
  expect(classicAttrs['data-tint']).toBe('classic')
  expect(classicAttrs['data-tint-region']).toBe('sidebar')
  expect(classicAttrs.style).toBeUndefined()

  const darkerAttrs = tintAttrs({ role: 'primary', grade: -70, saturation: 145 }, { region: 'sidebar' })
  expect(darkerAttrs['data-tint']).toBe('toned')
  expect(darkerAttrs['data-tint-role']).toBe('primary')
  expect(darkerAttrs['data-tint-shade']).toBe('darker')
  expect((darkerAttrs.style as Record<string, string>)['--tint-paper-l']).toContain('--color-tint-primary-dark')
  expect((darkerAttrs.style as Record<string, string>)['--tint-paper-d']).toContain('--color-tint-primary-dark')

  // Every harmony role fill, foreground, ink and polarity tint seed holds WCAG & APCA contrast across all 4 harmonies and both schemes
  const palette = colorPalette({ id: 'tint-check', label: 'Tint check', color: '#00857a' })
  for (const harmony of COLOR_HARMONIES) {
    for (const scheme of ['light', 'dark'] as const) {
      const c = tokensFor({ ...palette, harmony }, scheme).colors
      for (const slot of [1, 2, 3, 4] as const) {
        expect(labelReads(c[`harmony-${slot}-foreground`]!, c[`harmony-${slot}-fill`]!, 4.5)).toBe(true)
        expect(contrast(c[`harmony-${slot}-ink`]!, c['paper']!)).toBeGreaterThanOrEqual(4.5)
        expect(Math.abs(apca(c[`harmony-${slot}-foreground`]!, c[`harmony-${slot}-fill`]!))).toBeGreaterThanOrEqual(65)
      }
      for (const role of PALETTE_ROLES) {
        const lightSeed = c[`tint-${role}-light`]!
        const darkSeed = c[`tint-${role}-dark`]!
        expect(fromHex(lightSeed).L).toBeGreaterThanOrEqual(0.9)
        expect(fromHex(darkSeed).L).toBeLessThanOrEqual(0.23)
        expect(contrast('#4a4a4a', lightSeed)).toBeGreaterThanOrEqual(4.5)
        expect(contrast('#bcbcbc', darkSeed)).toBeGreaterThanOrEqual(4.5)
      }
      expect(contrast(c['tint-accent-on-dark']!, '#242424')).toBeGreaterThanOrEqual(4.5)
      expect(contrast(c['tint-accent-on-light']!, '#e2e2e2')).toBeGreaterThanOrEqual(4.5)
    }
  }

  // Render components with tint and palette-role color overrides and verify accessible roles + attributes
  render(
    <div>
      <TitleBar tint="soft">Top bar</TitleBar>
      <Sidebar aria-label="Primary navigation" tint={{ role: 'primary', grade: -65, saturation: 140 }}>
        <SidebarGroup>
          <NavItem current icon={<Icon name="inbox" />}>Inbox</NavItem>
        </SidebarGroup>
      </Sidebar>
      <Card title="Tinted card" tint={{ shade: 'lighter', material: 'frosted' }}>Body</Card>
      <Button color="harmony-2">Harmony action</Button>
      <Badge color="spot">Spot badge</Badge>
    </div>,
  )

  expect(screen.getByRole('banner').getAttribute('data-tint')).toBe('toned')
  expect(screen.getByRole('banner').getAttribute('data-tint-shade')).toBe('soft')
  const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
  expect(nav.closest('[data-slot="sidebar"]')?.getAttribute('data-tint-role')).toBe('primary')
  expect(nav.closest('[data-slot="sidebar"]')?.getAttribute('data-tint-shade')).toBe('darker')
  const card = screen.getByRole('heading', { name: 'Tinted card' }).closest('[data-slot="card"]')
  expect(card?.getAttribute('data-tint-shade')).toBe('lighter')
  expect(card?.getAttribute('data-tint-material')).toBe('frosted')

  const harmonyBtn = screen.getByRole('button', { name: 'Harmony action' })
  expect(harmonyBtn.getAttribute('data-own-color')).toBe('role')
  expect(harmonyBtn.getAttribute('data-own-role')).toBe('harmony-2')
  expect(CONTROL_PALETTE_ROLES).toContain('spot')
})

test('ColorPicker supports popover swatch picking, hex editing, inline rendering, and custom ThemeRadii tokens', async () => {
  const onChange = vi.fn()
  function PopoverHarness() {
    const [val, setVal] = React.useState('#00857a')
    return (
      <ColorPicker
        aria-label="Accent colour"
        value={val}
        harmony="tetradic"
        onValueChange={(next) => {
          setVal(next)
          onChange(next)
        }}
      />
    )
  }

  render(<PopoverHarness />)
  const trigger = screen.getByRole('button', { name: 'Accent colour' })
  expect(trigger.textContent?.toLowerCase()).toContain('#00857a')

  fireEvent.click(trigger)
  const blueSwatch = await screen.findByRole('button', { name: 'Blue' })
  const popoverContent = document.querySelector('[data-slot="color-picker-content"]')
  expect(popoverContent?.className).toContain('max-h-(--available-height)')
  expect(popoverContent?.className).not.toContain('max-h-[min(--spacing(80)')
  const area = popoverContent?.querySelector('[data-slot="color-picker-area"]')
  const areaThumb = popoverContent?.querySelector('[data-slot="color-picker-area-thumb"]')
  expect(area?.className).not.toContain('overflow-hidden')
  expect(areaThumb?.className).not.toContain('-translate-x-1/2')
  expect(areaThumb?.className).not.toContain('-translate-y-1/2')
  fireEvent.click(blueSwatch)
  await waitFor(() => expect(onChange).toHaveBeenCalledWith('#297abc'))
  await waitFor(() => expect(trigger.textContent?.toLowerCase()).toContain('#297abc'))

  // Inline mode mounts hex input and swatches directly, filters invalid swatches, and forwards aria-labelledby/describedby
  render(
    <>
      <span id="inline-label">Inline brand</span>
      <span id="inline-desc">Hex picker</span>
      <ColorPicker
        aria-labelledby="inline-label"
        aria-describedby="inline-desc"
        inline
        value="#297abc"
        swatches={['#297abc', 'not-a-hex', '']}
        harmony="analogous"
        onValueChange={onChange}
      />
    </>,
  )
  const hexInputs = screen.getAllByLabelText('Hex colour')
  expect(hexInputs.length).toBeGreaterThanOrEqual(1)
  const inlineContent = document.querySelector('[data-slot="color-picker-inline"]')
  // Clipboard failure falls back cleanly by selecting the hex input instead of doing nothing silently.
  const copyButton = within(inlineContent as HTMLElement).getByRole('button', { name: 'Copy hex colour' })
  const inlineHex = within(inlineContent as HTMLElement).getByLabelText('Hex colour') as HTMLInputElement
  const selectSpy = vi.spyOn(inlineHex, 'select')
  fireEvent.click(copyButton)
  expect(document.activeElement).toBe(inlineHex)
  expect(selectSpy).toHaveBeenCalled()
  expect(inlineContent?.getAttribute('aria-labelledby')).toBe('inline-label')
  expect(inlineContent?.getAttribute('aria-describedby')).toBe('inline-desc')
  expect(inlineContent?.querySelectorAll('[data-slot="color-picker-swatches"] button').length).toBe(1)

  // Invalid colorPalette input falls back to valid hex tokens without NaN
  const fallbackTokens = tokensFor(colorPalette({ id: 'bad', label: 'Bad', color: 'not-a-color' }), 'light')
  expect(fallbackTokens.colors['primary']).toMatch(/^#[0-9a-f]{6}$/)

  // ThemePick.ground preserves curated surfaces overlay/popover/input and keeps piena sidebar on brand hue
  const curated = colorPalette({ id: 'cur', label: 'Cur', color: '#00857a' })
  const curatedWithOverlay = {
    ...curated,
    surfaces: {
      light: { ...curated.surfaces!.light, input: '#6a6a6a' },
      dark: { ...curated.surfaces!.dark, overlay: '#2d2d30' },
    },
  }
  const overridden = themeVariables({ theme: curatedWithOverlay, scheme: 'dark', ground: 'neutral' })
  expect(overridden['--color-overlay']).toBe('#2d2d30')

  const presetPiena = {
    id: 'preset-piena',
    label: 'Preset',
    hue: 220,
    chroma: 0.01,
    accent: [0.16, 175] as const,
    sidebar: 'piena' as const,
    palette: 'crisp' as const,
  }
  const withWarmGround = themeVariables({ theme: presetPiena, scheme: 'light', ground: '#e8772e' })
  expect(huesApart(fromHex(withWarmGround['--color-sidebar-paper']!).h, 175)).toBeLessThan(10)

  // Custom radii (including pill buttons and chips) write exact CSS radius tokens
  const scope = document.createElement('div')
  applyTheme(scope, {
    theme: {
      ...colorPalette({ id: 'custom-radii', label: 'Custom radii', color: '#00857a' }),
      radii: { sm: 2, md: 12, lg: 20, xl: 20, button: 9999, chip: 9999 },
    },
    scheme: 'light',
  })
  expect(scope.style.getPropertyValue('--radius-sm')).toBe('2px')
  expect(scope.style.getPropertyValue('--radius-md')).toBe('12px')
  expect(scope.style.getPropertyValue('--radius-lg')).toBe('20px')
  expect(scope.style.getPropertyValue('--radius-button')).toBe('9999px')
  expect(scope.style.getPropertyValue('--radius-chip')).toBe('9999px')

  // colorPalette accepts material ('glass' default vs 'solid'), and ThemeGallery previews harmony & glass live
  const glassTheme = colorPalette({ id: 'redline', label: 'Redline', color: '#e61e32', sidebar: 'scura', harmony: 'complementary' })
  const solidTheme = colorPalette({ id: 'solid', label: 'Solid', color: '#e61e32', material: 'solid' })
  expect(tokensFor(glassTheme, 'light').attributes['data-material']).toBe('glass')
  expect(tokensFor(solidTheme, 'light').attributes['data-material']).toBeUndefined()

  const { container, rerender } = render(
    <ThemeGallery themes={[glassTheme]} scheme="light" harmony="tetradic" material="glass" label="Curated" selected={glassTheme.id} onTheme={() => {}} />,
  )
  const tile = screen.getByRole('radio', { name: 'Redline' })
  const styled = tile.firstElementChild as HTMLElement
  expect(styled.style.getPropertyValue('--glass-ground')).toMatch(/^#[0-9a-f]{8}$/i)
  expect(container.querySelectorAll('.bg-harmony-4')).toHaveLength(1)

  rerender(
    <ThemeGallery themes={[glassTheme]} scheme="light" harmony="monochromatic" material="solid" label="Curated" selected={glassTheme.id} onTheme={() => {}} />,
  )
  expect(styled.style.getPropertyValue('--glass-ground')).toBe('')
  expect(container.querySelectorAll('.bg-harmony-4')).toHaveLength(0)
})

// The CLI reads dist/, which the tests run without (CI builds after testing): what it can do without dist is refuse an
// input with no colour, and what it prints is the engine's `harmonyColors` and `tokensFor`, read here from the source.
test('sigrid-colors refuses an input without a colour, and prints the four harmonies and the chosen one in both schemes', () => {
  const run = spawnSync(process.execPath, [`${root}bin/sigrid-colors.mjs`, '--harmony', 'tetradic', '--json'], { encoding: 'utf8' })
  expect(run.status).toBe(2)
  expect(run.stderr).toContain('usage: sigrid-colors')
  const harmonies = Object.fromEntries(COLOR_HARMONIES.map((h) => [h, harmonyColors('#00857a', h)]))
  expect(Object.keys(harmonies)).toEqual([...COLOR_HARMONIES])
  for (const colors of Object.values(harmonies)) for (const c of colors) expect(c).toMatch(/^#[0-9a-f]{6}$/)
  const theme = colorPalette({ id: 'yours', label: 'Yours', color: '#00857a', harmony: 'tetradic' })
  const light = tokensFor(theme, 'light', presetTone('vivid'))
  const dark = tokensFor(theme, 'dark', presetTone('vivid'))
  expect(light.attributes['data-harmony']).toBe('tetradic')
  expect(light.colors['harmony-4']).toMatch(/^#[0-9a-f]{6}$/)
  expect(dark.attributes['data-harmony']).toBe('tetradic')
})

test('Select keeps colour marks in the trigger and shows tags only in the open list', async () => {
  type SwatchOption = SelectOption & { swatches: readonly string[] }
  const options: SwatchOption[] = [
    { value: 'blue', label: 'Blue', swatches: ['#f0f5f4', '#297abc'] },
    { value: 'teal', label: 'Teal', swatches: ['#f0f5f4', '#00857a'], tags: ['Cool', 'Muted'] },
  ]
  function Harness() {
    const [value, setValue] = React.useState('blue')
    return (
      <Select<SwatchOption>
        aria-label="Theme"
        options={options}
        value={value}
        onValueChange={setValue}
        renderMark={(opt) => (
          <span role="img" aria-label={`${opt.label} preview`}>
            {opt.swatches.join(',')}
          </span>
        )}
      />
    )
  }

  render(<Harness />)
  const trigger = screen.getByRole('combobox', { name: 'Theme' })
  expect(within(trigger).getByRole('img', { name: 'Blue preview' })).toBeTruthy()

  fireEvent.click(trigger)
  const tealOption = await screen.findByRole('option', { name: /Teal/ })
  expect(within(tealOption).getByRole('img', { name: 'Teal preview' })).toBeTruthy()
  expect(within(tealOption).getByText('Cool')).toBeTruthy()
  expect(within(tealOption).getByText('Muted')).toBeTruthy()

  fireEvent.pointerDown(tealOption)
  fireEvent.click(tealOption)
  expect(await within(trigger).findByRole('img', { name: 'Teal preview' })).toBeTruthy()
  expect(within(trigger).queryByText('Muted')).toBeNull()
})

test('BaseColorChoice keeps its radiogroup keyboard-reachable when a custom hex outside presets is active', () => {
  render(
    <BaseColorChoice
      color="#123456"
      seed="#3b6ef5"
      onColor={() => {}}
      text={{ label: 'Base colour', hint: 'Pick one', theme: 'Theme', picker: 'Custom' }}
    />,
  )
  const radios = screen.getAllByRole('radio')
  const tabbable = radios.filter((el) => el.getAttribute('tabindex') === '0')
  expect(tabbable).toHaveLength(1)
  expect(tabbable[0]?.textContent).toBe('Theme')
})

test('Dot supports ControlPaletteRole, normalizeTint({}) preserves region inheritance, unified AppShell top-start follows sidebar tint, and Menubar propagates menuTint to submenus', async () => {
  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const { container } = render(
    <div>
      <Dot color="spot" />
      <Dot color="harmony-2" />
      <Dot color="invalid-role-name" />
    </div>,
  )
  const dots = container.querySelectorAll<HTMLElement>('[data-slot="dot"]')
  expect(dots[0]?.getAttribute('data-own-color')).toBe('role')
  expect(dots[0]?.getAttribute('data-own-role')).toBe('spot')
  expect(dots[1]?.getAttribute('data-own-color')).toBe('role')
  expect(dots[1]?.getAttribute('data-own-role')).toBe('harmony-2')
  expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid Dot color'))

  // Empty `{}` tint objects must return null so `data-tint="classic"` does not suppress theme-level `[data-region-tints]`.
  expect(normalizeTint({})).toBeNull()
  expect(tintAttrs({}, { region: 'sidebar' })).toEqual({ 'data-tint-region': 'sidebar' })
  expect(normalizeTint({ grade: Number.NaN })).toMatchObject({ mode: 'classic', grade: 0 })
  expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid tint grade'))
  warnSpy.mockRestore()

  // Unified sheet AppShell top-start cell mirrors the sidebar's tint and region.
  const unified = render(
    <AppShell
      frame="sheet"
      top="unified"
      contentLabel="Main"
      sidebar={
        <Sidebar aria-label="Nav" tint="darker">
          <SidebarGroup>
            <NavItem current>Home</NavItem>
          </SidebarGroup>
        </Sidebar>
      }
    >
      <div>Body</div>
    </AppShell>,
  )
  const topStart = unified.container.querySelector<HTMLElement>('[data-slot="app-shell-top-start"]')
  expect(topStart?.getAttribute('data-tint-region')).toBe('sidebar')
  expect(topStart?.getAttribute('data-tint')).toBe('toned')
  expect(topStart?.getAttribute('data-tint-shade')).toBe('darker')
  unified.unmount()

  // Menubar forwards `menuTint` down to nested `DropdownMenuSubContent` submenus.
  render(
    <Menubar
      aria-label="Main menu"
      menuTint={{ shade: 'darker', material: 'blur' }}
      menus={[
        {
          id: 'file',
          label: 'File',
          items: (
            <DropdownMenuSub open>
              <DropdownMenuSubTrigger>Recent</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem>Project A</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ),
        },
      ]}
    />,
  )
  fireEvent.click(screen.getByRole('menuitem', { name: 'File' }))
  await waitFor(() => {
    const sub = document.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]')
    expect(sub).not.toBeNull()
    expect(sub?.getAttribute('data-tint')).toBe('toned')
    expect(sub?.getAttribute('data-tint-shade')).toBe('darker')
    expect(sub?.getAttribute('data-tint-material')).toBe('blur')
  })
})
