// A theme from two colours (owner, 2026-11-22: «due colori e poi un accento»): the theme colour and the spot colour
// matched to it. The spot is for what asks for attention: it must be seen without text, carry a readable label, and
// read as text on the page; and it never sits where the fixed red is.
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { SPOT_KINDS, colorTheme, isSpotKind, spotOf, spotSuggestions, themeTokens } from '../src'
import { ColorMatch } from '../src/assemblies'
import { LABEL_LC, LABEL_WCAG, apca, contrast, fromHex, luminance } from '../src/theme-engine'
import { settle } from './helpers'

const COLORS = ['#00857a', '#d1453b', '#eb6f0a', '#f5b800', '#058527', '#3db8e5', '#246fe0', '#7b3ff2', '#d6246e', '#3d4350']
const AS_CHOSEN = { intensity: 'theme', light: 'theme' } as const
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

test('three spot colours for a theme colour, each another colour than it and none near the fixed red', () => {
  for (const color of COLORS) {
    const spots = spotSuggestions(color)
    expect(Object.keys(spots)).toEqual([...SPOT_KINDS])
    const all = SPOT_KINDS.map((kind) => spots[kind])
    expect(new Set(all).size, color).toBe(3)
    for (const spot of all) {
      expect(spot).toMatch(/^#[0-9a-f]{6}$/)
      expect(apart(fromHex(spot).h, 27), `${color} ${spot}`).toBeGreaterThanOrEqual(20)
    }
  }
  // Something that is not a colour still gets three proposals.
  expect(Object.values(spotSuggestions('teal')).every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true)
})

test('the spot tokens hold their thresholds in light and in dark, for every proposal of every colour', () => {
  for (const color of COLORS) {
    for (const spot of SPOT_KINDS) {
      for (const scheme of ['light', 'dark'] as const) {
        const c = themeTokens(colorTheme({ id: 'two', label: 'Two', color, spot }), scheme, null, AS_CHOSEN).colors
        const where = `${color} ${spot} ${scheme}`
        // The label on the spot fill (ADR-0003: APCA >= 65 and WCAG >= 3:1), and the spot as text (4.5:1).
        expect(apca(c['spot-foreground']!, c['spot']!), where).toBeGreaterThanOrEqual(LABEL_LC)
        expect(contrast(c['spot-foreground']!, c['spot']!), where).toBeGreaterThanOrEqual(LABEL_WCAG)
        for (const bg of [c['paper']!, c['raised']!, c['sidebar-paper']!, c['spot-soft']!]) expect(contrast(c['spot-ink']!, bg), where).toBeGreaterThanOrEqual(4.5)
        // Another colour than the theme's own fill.
        expect(c['spot'], where).not.toBe(c['primary'])
      }
    }
  }
})

test('with no spot named, the engine works one out from the theme colour: another hue, held on every background', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const c = themeTokens(colorTheme({ id: 'one', label: 'One', color: '#00857a' }), scheme, null, AS_CHOSEN).colors
    const balanced = themeTokens(colorTheme({ id: 'one', label: 'One', color: '#00857a', spot: 'balanced' }), scheme, null, AS_CHOSEN).colors
    // The split complement, the same as asking for it by name.
    for (const token of ['spot', 'spot-foreground', 'spot-soft', 'spot-ink']) expect(c[token], token).toBe(balanced[token])
    expect(c['spot']).not.toBe(c['primary'])
    expect(apca(c['spot-foreground']!, c['spot']!), 'label on the spot (APCA)').toBeGreaterThanOrEqual(LABEL_LC)
    expect(contrast(c['spot-foreground']!, c['spot']!), 'label on the spot (WCAG)').toBeGreaterThanOrEqual(LABEL_WCAG)
    for (const bg of ['paper', 'sidebar-paper', 'raised', 'spot-soft']) expect(contrast(c['spot-ink']!, c[bg]!), `spot as text on ${bg}`).toBeGreaterThanOrEqual(4.5)
  }
})

test('a theme that asks for no spot has the spot tokens equal to its own fill and accent', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const c = themeTokens(colorTheme({ id: 'one', label: 'One', color: '#00857a', spot: null }), scheme, null, AS_CHOSEN).colors
    expect(c['spot']).toBe(c['primary'])
    expect(c['spot-foreground']).toBe(c['primary-foreground'])
    expect(c['spot-soft']).toBe(c['accent-soft'])
    expect(c['spot-ink']).toBe(c['accent'])
  }
})

test('the grays are one neutral ladder in light and in dark: the sidebar below the page, the sheets above, the lines apart', () => {
  const neutral = (hex: string) => hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7)
  const SURFACES = ['paper', 'paper-2', 'sidebar-paper', 'raised', 'line']
  for (const color of COLORS) {
    for (const scheme of ['light', 'dark'] as const) {
      const theme = colorTheme({ id: 'one', label: 'One', color })
      const where = `${color} ${scheme}`
      // Neutral whatever the colour and whatever the tone: the default tone (no tone given) tints no surface either.
      for (const tone of [AS_CHOSEN, null, { intensity: 'faded', light: 'theme' }] as const) {
        const toned = themeTokens(theme, scheme, null, tone).colors
        for (const name of SURFACES) expect(neutral(toned[name]!), `${where} ${name} ${tone?.intensity ?? 'default'}`).toBe(true)
        expect(luminance(toned['sidebar-paper']!), where).toBeLessThan(luminance(toned['paper']!))
      }
      const t = themeTokens(theme, scheme, null, AS_CHOSEN)
      const c = t.colors
      // The sidebar is the ground and the sheets are lifted, in both schemes.
      expect(luminance(c['raised']!), where).toBeGreaterThan(luminance(c['paper']!))
      // The same step between the sidebar and the page in both schemes, and lines that read without ruling the page.
      const side = contrast(c['sidebar-paper']!, c['paper']!)
      expect(side, where).toBeGreaterThanOrEqual(1.06)
      expect(side, where).toBeLessThanOrEqual(1.1)
      const line = contrast(c['line']!, c['paper']!)
      expect(line, where).toBeGreaterThanOrEqual(1.28)
      expect(line, where).toBeLessThanOrEqual(1.37)
      expect(contrast(c['line']!, c['sidebar-paper']!), where).toBeGreaterThanOrEqual(1.18)
      expect(contrast(c['line']!, c['raised']!), where).toBeGreaterThanOrEqual(1.15)
      // The ladder leaves the text where it was designed: the engine does not have to move it.
      for (const role of ['ink', 'inkSoft', 'inkMute']) expect(t.corrected, where).not.toContain(role)
    }
  }
  // The light page is a near-white and only the sheets are pure white.
  const light = themeTokens(colorTheme({ id: 'one', label: 'One', color: '#00857a' }), 'light', null, AS_CHOSEN).colors
  expect(light['paper']).not.toBe('#ffffff')
  expect(light['raised']).toBe('#ffffff')
})

test('a pick names a proposal or a colour of its own; anything else is no spot', () => {
  expect(spotOf({ color: '#00857a', spot: 'loud' })).toBe(spotSuggestions('#00857a').loud)
  expect(spotOf({ color: '#00857a', spot: '#AA3300' })).toBe('#aa3300')
  for (const no of [null, undefined, 'none', 'Balanced', 'red']) expect(spotOf({ color: '#00857a', spot: no as string | null })).toBeUndefined()
  expect(isSpotKind('balanced')).toBe(true)
  expect(isSpotKind('constructor')).toBe(false)
  expect(colorTheme({ id: 'one', label: 'One', color: '#00857a', spot: 'none' }).spot).toBeUndefined()
})

test('ColorMatch: two radio groups, the proposals named, a pick reported', async () => {
  const onColor = vi.fn()
  const onSpot = vi.fn()
  render(
    <ColorMatch
      colors={[{ color: '#00857a', label: 'Teal' }, { color: '#246fe0', label: 'Blue' }]}
      color="#00857a" spot="balanced" scheme="light" onColor={onColor} onSpot={onSpot}
      text={{ color: 'Theme colour', spot: 'Spot colour', own: 'Your own colour', none: 'None', kinds: { quiet: 'Quiet', balanced: 'Balanced', loud: 'Loud' }, sample: { action: 'Save', chosen: 'Today', row: 'Upcoming', due: 'Due now', running: 'Running' } }}
    />,
  )
  expect(screen.getByRole('radio', { name: 'Teal' }).getAttribute('aria-checked')).toBe('true')
  expect(screen.getByRole('radio', { name: 'Balanced' }).getAttribute('aria-checked')).toBe('true')
  fireEvent.click(screen.getByRole('radio', { name: 'Blue' }))
  await settle()
  expect(onColor).toHaveBeenCalledWith('#246fe0')
  fireEvent.click(screen.getByRole('radio', { name: 'Loud' }))
  await settle()
  expect(onSpot).toHaveBeenCalledWith('loud')
  fireEvent.click(screen.getByRole('radio', { name: 'None' }))
  await settle()
  expect(onSpot).toHaveBeenCalledWith(null)
  fireEvent.change(screen.getByLabelText('Spot colour: Your own colour'), { target: { value: '#aa3300' } })
  expect(onSpot).toHaveBeenCalledWith('#aa3300')
})

test('accentAt scheme: a pale and a deep shade of one hue give the same accents, each where its scheme reads it best, and every threshold holds', () => {
  const pale = colorTheme({ id: 'a', label: 'A', color: '#d0b2ff', accentAt: 'scheme' })
  const deep = colorTheme({ id: 'a', label: 'A', color: '#674698', accentAt: 'scheme' })
  // The two shades are 2° apart on the wheel: the accents are the same lightness and saturation, that hue apart.
  for (const scheme of ['light', 'dark'] as const) {
    const [a, b] = [fromHex(pale.surfaces![scheme].accent), fromHex(deep.surfaces![scheme].accent)]
    expect(Math.abs(a.L - b.L), scheme).toBeLessThan(0.005)
    expect(Math.abs(a.C - b.C), scheme).toBeLessThan(0.005)
    expect(Math.abs(a.h - b.h), scheme).toBeLessThan(3)
  }
  for (const scheme of ['light', 'dark'] as const) {
    const c = themeTokens(pale, scheme, null, AS_CHOSEN).colors
    for (const bg of ['paper', 'sidebar-paper', 'raised']) expect(contrast(c['accent']!, c[bg]!), `${scheme}: accent on ${bg}`).toBeGreaterThanOrEqual(4.5)
    expect(apca(c['primary-foreground']!, c['primary']!), `${scheme}: label on the fill (APCA)`).toBeGreaterThanOrEqual(LABEL_LC)
    expect(contrast(c['primary-foreground']!, c['primary']!), `${scheme}: label on the fill (WCAG)`).toBeGreaterThanOrEqual(LABEL_WCAG)
  }
  // Light: a deep accent; dark: a light one.
  expect(fromHex(pale.surfaces!.light.accent).L).toBeLessThan(0.5)
  expect(fromHex(pale.surfaces!.dark.accent).L).toBeGreaterThan(0.75)
  // As given (the default) the colour stays what it was.
  expect(colorTheme({ id: 'a', label: 'A', color: '#d0b2ff' }).surfaces!.light.accent).toBe('#d0b2ff')
})

test('a ground tints the grays with its hue, a breath in light and more in dark; without one they are neutral', () => {
  const plain = colorTheme({ id: 'a', label: 'A', color: '#006398' })
  const slate = colorTheme({ id: 'a', label: 'A', color: '#006398', ground: '#1a202c' })
  const g = fromHex('#1a202c')
  for (const scheme of ['light', 'dark'] as const) {
    const page = fromHex(slate.surfaces![scheme].paper)
    expect(Math.abs(page.L - fromHex(plain.surfaces![scheme].paper).L), `${scheme}: same lightness`).toBeLessThan(0.01)
    expect(page.C, `${scheme}: tinted`).toBeGreaterThan(0.001)
    expect(Math.abs(((page.h - g.h + 540) % 360) - 180), `${scheme}: the ground's hue`).toBeLessThan(8)
    expect(fromHex(plain.surfaces![scheme].paper).C, `${scheme}: neutral without a ground`).toBeLessThan(0.001)
  }
  expect(fromHex(slate.surfaces!.dark.paper).C).toBeGreaterThan(fromHex(slate.surfaces!.light.paper).C)
  for (const scheme of ['light', 'dark'] as const) {
    const c = themeTokens(slate, scheme, null, AS_CHOSEN).colors
    expect(contrast(c['ink-mute']!, c['paper']!), `${scheme}: muted text`).toBeGreaterThanOrEqual(4.5)
  }
})

test('universal polarity rule: luminous brands stay true in light and dark, mid-tones take crisp white ink, and accent-mark holds 3:1 everywhere', () => {
  // Luminous accents (Solar, Citrus, Mint, Ice Sky): dark ink and exact brand colour in both schemes.
  for (const hex of ['#ffc300', '#e4fd97', '#99e1d9', '#7dd3fc']) {
    for (const scheme of ['light', 'dark'] as const) {
      const tk = themeTokens(colorTheme({ id: 'lum', label: 'Lum', color: hex }), scheme, null, AS_CHOSEN)
      const c = tk.colors
      expect(c['primary'], `${hex} ${scheme}`).toBe(hex)
      expect(luminance(c['primary-foreground']!), `${hex} ${scheme}: dark ink`).toBeLessThan(0.05)
      expect(apca(c['primary-foreground']!, c['primary']!), `${hex} ${scheme}: APCA`).toBeGreaterThanOrEqual(LABEL_LC)
      expect(contrast(c['accent-mark-foreground']!, c['accent-mark']!), `${hex} ${scheme}: mark icon`).toBeGreaterThanOrEqual(3)
      for (const bg of ['paper', 'sidebar-paper', 'raised']) expect(contrast(c['accent-mark']!, c[bg]!), `${hex} ${scheme}: mark on ${bg}`).toBeGreaterThanOrEqual(3)
      if (scheme === 'light') expect(tk.shape['--primary-edge'], `${hex} light edge`).not.toBe('none')
      else expect(tk.shape['--primary-edge'], `${hex} dark edge`).toBe('none')
    }
  }
  // Saturated mid-tones (Nitro, Emerald, Violet) and Nitro's blue spot: white ink in both schemes, never washed into chalky pastels.
  for (const hex of ['#d14500', '#10b981', '#8470ff']) {
    for (const scheme of ['light', 'dark'] as const) {
      const c = themeTokens(colorTheme({ id: 'mid', label: 'Mid', color: hex }), scheme, null, AS_CHOSEN).colors
      expect(luminance(c['primary-foreground']!), `${hex} ${scheme}: white ink`).toBeGreaterThan(0.8)
      expect(apca(c['primary-foreground']!, c['primary']!), `${hex} ${scheme}: APCA`).toBeGreaterThanOrEqual(LABEL_LC)
      expect(contrast(c['accent-mark-foreground']!, c['accent-mark']!), `${hex} ${scheme}: mark icon`).toBeGreaterThanOrEqual(3)
      expect(luminance(c['spot-foreground']!), `${hex} ${scheme}: spot ink`).toBeGreaterThan(0.8)
      expect(apca(c['spot-foreground']!, c['spot']!), `${hex} ${scheme}: spot APCA`).toBeGreaterThanOrEqual(LABEL_LC)
    }
  }
  // Very dark brands (Midnight, Forest): exact in light, lifted in dark to hold 3:1 against dark surfaces.
  for (const hex of ['#1e3a8a', '#166534']) {
    const light = themeTokens(colorTheme({ id: 'deep', label: 'Deep', color: hex }), 'light', null, AS_CHOSEN).colors
    const dark = themeTokens(colorTheme({ id: 'deep', label: 'Deep', color: hex }), 'dark', null, AS_CHOSEN).colors
    expect(light['primary']).toBe(hex)
    expect(luminance(dark['primary-foreground']!)).toBeGreaterThan(0.8)
    for (const bg of ['paper', 'sidebar-paper', 'raised']) expect(contrast(dark['primary']!, dark[bg]!), `${hex} dark on ${bg}`).toBeGreaterThanOrEqual(3)
  }
})

test('under strong control borders the control border holds 3:1 on the chosen row too, in both schemes', () => {
  for (const color of ['#006398', '#d0b2ff', '#68ddb8', '#ffa3c8', '#f2b966']) {
    const theme = { ...colorTheme({ id: 'a', label: 'A', color, accentAt: 'scheme', ground: '#1a202c' }), controls: 'strong' as const }
    for (const scheme of ['light', 'dark'] as const) {
      const c = themeTokens(theme, scheme, null, AS_CHOSEN).colors
      expect(contrast(c['input']!, c['selected']!), `${color} ${scheme}`).toBeGreaterThanOrEqual(3)
    }
  }
})
