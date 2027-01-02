import { readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { expect, test, vi } from 'vitest'
import { styles } from '../showcase/style-index'
import { mapDesign } from '../showcase/stringers'
import {
  ASHFALL_THEME,
  ANDANTE_THEME,
  CORALLO_THEME,
  DEFAULT_NAV_COUNTS,
  DEFAULT_NAV_MARK,
  DirectionProvider,
  FRAME_IDS,
  FRAME_PRESETS,
  LABEL_LC,
  LABEL_WCAG,
  MERIDIAN_THEME,
  MONO_FONT_VARIABLE,
  PALETTE_PRESETS,
  PALETTE_PRESET_IDS,
  PROFILES,
  THEME_ATTRIBUTES,
  THEME_NAV_COUNTS,
  THEME_NAV_MARKS,
  THEME_PRESETS,
  THEME_PRESET_IDS,
  TONE_GRADE_RANGE,
  TONE_SATURATION_RANGE,
  TONE_PRESETS,
  TOUCH_TARGET,
  VELINA_THEME,
  LUME_THEME,
  OFFICE_PRO_THEME,
  WritingDirectionProvider,
  apca,
  applyDensity,
  applyDisplayType,
  applyFont,
  applyHeadingFont,
  applyNumericFont,
  applyTheme,
  applyThemePreset,
  applyThemeRegionTints,
  colorPalette,
  contrast,
  copyTheme,
  defineTheme,
  extendFrame,
  extendTheme,
  fontById,
  frameById,
  fromHex,
  isPalettePresetId,
  isThemeNavCounts,
  isThemeNavMark,
  isThemePreset,
  paletteDef,
  palettePresetById,
  presetTone,
  profileMotion,
  profileTone,
  themePalettes,
  themePresetById,
  themePresetTone,
  themeProfile,
  themeSounds,
  themeSpec,
  themeTints,
  themeTone,
  tokensFor,
  toneValues,
} from '../src'
import { root, walk } from './helpers'
import { benchSearch, readStagePick } from '../showcase/theme-address'

function readCssTree(file: string): string {
  const dir = dirname(file)
  return readFileSync(file, 'utf8').replace(
    /^\s*@import\s+['"](\.[^'"]+)['"]\s*;\s*$/gm,
    (_, rel: string) => readCssTree(resolve(dir, rel)),
  )
}

const css = readCssTree(`${root}src/styles/theme.css`)

test('Office Pro keeps compact document controls and legible surfaces across schemes and brand overrides', () => {
  expect(themePresetById('office-pro')).toBe(OFFICE_PRO_THEME)
  expect(OFFICE_PRO_THEME).toMatchObject({
    label: 'Office Pro', font: 'inter', iconPack: 'omakase',
    density: { control: { md: 32, sm: 28, xs: 24 }, row: { height: 28 } },
    look: { keys: 'boxed', room: 'snug', rowActions: 'contextual', elevation: 'hairline' },
  })
  expect(OFFICE_PRO_THEME).not.toHaveProperty('frame')
  for (const scheme of ['light', 'dark'] as const) {
    const { colors, attributes } = tokensFor(themeSpec('office-pro'), scheme)
    expect(attributes).toMatchObject({
      'data-chrome': 'minimal',
      'data-type-scale': 'desktop',
      'data-text-smoothing': 'grayscale',
    })
    expect(tokensFor(themeSpec(extendTheme('office-pro', { look: { textSmoothing: 'auto' } })), scheme).attributes)
      .not.toHaveProperty('data-text-smoothing')
    const branded = tokensFor(themeSpec(extendTheme('office-pro', { color: '#007568' })), scheme)
    expect(branded.colors.primary).not.toBe(colors.primary)
    expect(branded.colors.paper).toBe(colors.paper)
    expect(colors['sidebar-paper']).not.toBe(colors.paper)
    expect(contrast(colors.ink!, colors.paper!)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(colors.line!, colors.paper!)).toBeGreaterThanOrEqual(1.33)
  }
})

test('Lume keeps its depth across tones and brand colours while the accent follows the app', () => {
  expect(themePresetById('lume')).toBe(LUME_THEME)
  expect(LUME_THEME).toMatchObject({
    font: 'system', density: { control: { md: TOUCH_TARGET } },
    look: { typeScale: 'expressive', chrome: 'tactile', elevation: 'hairline', harmony: 'monochromatic' },
  })
  const levels = ['paper-2', 'paper', 'raised', 'overlay', 'popover'] as const
  const base = themeSpec('lume')
  for (const scheme of ['light', 'dark'] as const) {
    const { colors } = tokensFor(base, scheme)
    const surfaces = levels.map((key) => colors[key]!)
    const lightness = surfaces.map((hex) => fromHex(hex).L)
    expect(lightness[0]).toBeLessThan(lightness[1]!)
    expect(lightness[1]).toBeLessThan(lightness[2]!)
    if (scheme === 'dark') {
      expect(lightness[2]).toBeLessThan(lightness[3]!)
      expect(lightness[3]).toBeLessThan(lightness[4]!)
    } else {
      expect(new Set(surfaces.slice(2)).size).toBe(1)
    }
    for (const { color } of LUME_THEME.palettes) {
      const theme = themeSpec(extendTheme('lume', { color }))
      if (color !== LUME_THEME.color) expect(tokensFor(theme, scheme).colors.primary).not.toBe(colors.primary)
      for (const tone of TONE_PRESETS) {
        const actual = tokensFor(theme, scheme, presetTone(tone)).colors
        expect(levels.map((key) => actual[key])).toEqual(surfaces)
        for (const fill of surfaces) {
          expect(contrast(actual['ink-mute']!, fill)).toBeGreaterThanOrEqual(4.5)
          expect(contrast(actual['ring']!, fill)).toBeGreaterThanOrEqual(3)
        }
      }
    }
  }
})

test('every theme preset is pure declarative data over the base engine with zero theme-specific CSS or component branches', () => {
  // WritingDirectionProvider replaces DirectionProvider while keeping the alias for one version.
  expect(DirectionProvider).toBe(WritingDirectionProvider)

  // Axiom 1: zero archetype/ambient/theme-name selectors in theme.css — every visual trait comes from generic base-engine dials.
  expect(css).not.toMatch(/\[data-archetype=/)
  expect(css).not.toMatch(/\[data-ambient=/)
  expect(css).not.toMatch(/\[data-theme="(dreamdiver|neotokyo|margin|desk|kinetic|ashfall|meridian|brera|andante|velina|lume|office-pro|clean)"\]/)

  // Axiom 2: zero theme-name branches inside base components or helpers (`src/` outside preset tables).
  const themeBranch = /(?:theme|direction|archetype|ambient)\s*={2,3}\s*['"](dreamdiver|neotokyo|margin|desk|kinetic|ashfall|meridian|brera|andante|velina|lume|office-pro|clean)['"]/
  const branchOffenders = walk(join(root, 'src'))
    .map((file) => relative(root, file).replaceAll('\\', '/'))
    .filter((rel) => rel.endsWith('.ts') || rel.endsWith('.tsx'))
    .filter((rel) => themeBranch.test(readFileSync(join(root, rel), 'utf8')))
  expect(branchOffenders).toEqual([])

  // `kinetic` states its own ladder and base dials; `ashfall` uses hairline/airy/editorial/quiet; `dreamdiver` uses FrameDef flags.
  const kinetic = themeSpec({ theme: 'kinetic' })
  const light = tokensFor(kinetic, 'light').colors as Record<string, string>
  const dark = tokensFor(kinetic, 'dark').colors as Record<string, string>
  expect([light['paper'], light['raised'], dark['paper'], dark['raised']]).toEqual(['#f4f5f7', '#ffffff', '#161719', '#212224'])
  expect(tokensFor(kinetic, 'light').shape['--radius-lg']).toBe('18px')
  expect(tokensFor(kinetic, 'light').attributes).toMatchObject({
    'data-elevation': 'soft',
    'data-room': 'compact',
    'data-type-scale': 'expressive',
    'data-chrome': 'tactile',
    'data-charts': 'minimal',
  })
  expect(themePresetById('kinetic').density.control.md).toBe(44)

  const andante = themeSpec('andante')
  expect(themePresetById('andante')).toBe(ANDANTE_THEME)
  expect(ANDANTE_THEME).toMatchObject({ id: 'andante', label: 'Andante', font: 'system', color: '#dc4c3e', iconPack: 'tabler' })
  expect(CORALLO_THEME).toBe(ANDANTE_THEME)
  expect(themePresetById('corallo')).toBe(ANDANTE_THEME)
  expect(THEME_PRESET_IDS).not.toContain('corallo')
  expect(ANDANTE_THEME).not.toHaveProperty('frame')
  expect(themePalettes('andante')).toHaveLength(8)
  for (const scheme of ['light', 'dark'] as const) {
    const { colors, shape } = tokensFor(andante, scheme)
    expect([colors.paper, colors['sidebar-paper'], colors.line]).toEqual(
      scheme === 'light' ? ['#ffffff', '#fafbfd', '#dcdde4'] : ['#1f1f1f', '#262626', '#3d3d3d'],
    )
    expect(colors['paper-2']).toBe(colors['sidebar-paper'])
    expect(contrast(colors['ink-mute']!, colors['sidebar-paper']!)).toBeGreaterThanOrEqual(4.5)
    expect(shape).toMatchObject({ '--radius-checkbox': '9999px', '--radius-button': '6px', '--radius-sm': '4px' })
    const fill = ANDANTE_THEME.look.ownAccent![scheme]!.fill
    expect(colors.primary).toBe(fill)
    if (scheme === 'dark') expect(shape['--primary-edge']).toContain('inset')
    const custom = tokensFor(themeSpec(extendTheme('andante', { color: '#00857a' })), scheme)
    expect(custom.colors.primary).not.toBe(colors.primary)
    expect(custom.colors.paper).toBe(colors.paper)
    expect(custom.shape).toEqual(shape)
  }

  const meridian = themePresetById('meridian')
  expect(meridian.numeric?.font).toBe('geist-mono')
  // Meridian carries the one-weight Swiss scale: titles at 400, the hierarchy from size, interlinea and tracking.
  expect(meridian.heading?.weight).toBe(400)
  expect(tokensFor(themeSpec(meridian), 'light').attributes['data-type-scale']).toBe('swiss')
  expect(tokensFor(themeSpec(meridian), 'dark').colors['paper']).toBe('#161a21')

  expect(themePresetById('velina')).toBe(VELINA_THEME)
  expect(VELINA_THEME).toMatchObject({
    font: 'plex', heading: { font: 'instrument', weight: 400 },
    numeric: { font: 'plex-mono' }, monoFont: 'plex-mono',
    look: { typeScale: 'swiss', harmony: 'monochromatic', elevation: 'hairline' },
  })
  for (const scheme of ['light', 'dark'] as const) {
    const { colors } = tokensFor(themeSpec('velina'), scheme)
    expect(colors.paper).not.toBe(colors.raised)
    for (const surface of [colors.paper!, colors.raised!]) {
      expect(contrast(colors.ink!, surface)).toBeGreaterThanOrEqual(LABEL_WCAG)
      expect(contrast(colors['ink-mute']!, surface)).toBeGreaterThanOrEqual(LABEL_WCAG)
    }
  }

  const ashfall = themeSpec({ theme: 'ashfall' })
  const ashLight = tokensFor(ashfall, 'light').colors as Record<string, string>
  const ashDark = tokensFor(ashfall, 'dark').colors as Record<string, string>
  expect([ashLight['paper'], ashLight['raised'], ashDark['paper'], ashDark['raised']]).toEqual(['#ffffff', '#ffffff', '#131518', '#1a1d22'])
  expect(tokensFor(ashfall, 'light').attributes).toMatchObject({
    'data-elevation': 'hairline',
    'data-room': 'airy',
    'data-type-scale': 'editorial',
    'data-chrome': 'quiet',
  })
  expect(tokensFor(ashfall, 'light').shape['--radius-checkbox']).toBe('6px')
  // What a padded surface adds to l3 is never more than l3: a tight theme keeps tight dialogs, a square one square ones.
  const nest = (theme: Parameters<typeof themeSpec>[0]) => tokensFor(themeSpec(theme), 'light').shape['--radius-nest']
  expect(nest({ theme: 'neotokyo' })).toBe('2px')
  expect(nest('brera')).toBe('4px')
  expect(nest('margin')).toBe('0px')
  expect(nest('kinetic')).toBe('6px')
  expect(tokensFor(ashfall, 'light').shape['--radius-nest']).toBe('6px')
  expect(themePresetById('ashfall').density.control.md).toBe(36)
  expect(themePresetById('ashfall').font).toBe('system')
  expect(tokensFor(ashfall, 'light').attributes['data-text-smoothing']).toBe('grayscale')
  expect(themePresetById('ashfall').iconPack).toBe('lucide')

  // The form of the passing light is the theme's: Neo-Tokyo asks for the laser, the others keep the sheen.
  expect(themeSpec({ theme: 'neotokyo' }).attention).toBe('laser')
  expect(tokensFor(themeSpec({ theme: 'neotokyo' }), 'dark').attributes['data-attention']).toBe('laser')
  expect(tokensFor(ashfall, 'light').attributes['data-attention']).toBeUndefined()

  const dd = themeSpec({ theme: 'dreamdiver' })
  for (const scheme of ['light', 'dark'] as const) {
    const { colors } = tokensFor(dd, scheme)
    expect(colors.paper).not.toBe(colors.raised)
    expect(colors.paper).not.toBe(tokensFor(ashfall, scheme).colors.paper)
    expect(contrast(colors.ink!, colors.paper!)).toBeGreaterThanOrEqual(LABEL_WCAG)
  }
  expect(dd.keys).toBe('boxed')
  expect(dd.tabs).toBe('bold')
  expect(dd.statusStrip).toBe('tall')
  expect(dd.room).toBe('snug')
  expect(dd.radii?.chip).toBe(4)
  expect(themePresetById('dreamdiver').density.control.md).toBe(32)
  expect(themePresetById('dreamdiver').font).toBe('system')
  expect(themePresetById('dreamdiver').motion).toEqual({ ease: 'fluent', pace: 0.9, figures: 'fast' })

  expect(extendTheme('kinetic', { motion: { pace: 1.2 } }).motion).toEqual({ ease: 'ease-out', pace: 1.2, figures: 'normal' })
  expect(themePresetById('margin')).toMatchObject({ iconPack: 'carbon', motion: { figures: 'still' } })
  expect(themePresetById('meridian')).toMatchObject({ iconPack: 'remix', motion: { figures: 'faster' } })

  // `extendTheme` and `defineTheme` derive custom complete themes cleanly while preserving all inherited dials.
  const branded = extendTheme(ASHFALL_THEME, {
    id: 'harbor',
    label: 'Harbor',
    color: '#00857a',
    harmony: 'complementary',
    density: 'compact',
  })
  expect(branded.id).toBe('harbor')
  expect(branded.color).toBe('#00857a')
  expect(branded.look.harmony).toBe('complementary')
  expect(branded.density.control.md).toBe(32)
  // The frame is the app's own: no theme carries one, built in or derived.
  expect(THEME_PRESETS.some((theme) => 'frame' in theme)).toBe(false)
  expect(defineTheme(branded)).toBe(branded)

  // «Calm» is a position of the dials, not a look: every theme starts from one profile and may take another.
  expect(PROFILES.map((profile) => profile.id)).toEqual(['calm', 'balanced', 'vivid'])
  expect(themeProfile('neotokyo')).toBe('vivid')
  expect(profileTone('balanced')).toBeNull()
  expect(profileMotion('calm').preset).toBe('quiet')

  // Axiom 3: every built-in theme is 100% reproducible using only base-engine APIs (`colorPalette`, `applyTheme`, `applyFont`, `applyDensity`).
  const fromPreset = document.createElement('div')
  const fromBase = document.createElement('div')
  document.body.append(fromPreset, fromBase)
  for (const def of THEME_PRESETS) {
    // An unknown or missing colour is the theme's own seed, and every theme has its sounds and curated palettes.
    expect(themeSpec({ theme: def, color: 'teal' })).toEqual(themeSpec({ theme: def }))
    expect(themeSounds(def)).not.toBeNull()
    const palettes = themePalettes(def)
    expect(palettes.length).toBe(def.palettes.length)
    expect(palettes.length).toBeGreaterThanOrEqual(4)
    expect(def.density.row.height).toBeLessThanOrEqual(72)
    expect(TOUCH_TARGET).toBe(44)

    // Compare DOM state of `applyThemePreset` vs calling only base APIs with `def.look`, `def.density`, `def.font`.
    applyThemePreset(fromPreset, def, { scheme: 'dark' })
    const { ownAccent, surfaces, ...lookDials } = def.look
    const manualTheme = colorPalette({
      id: def.id,
      label: def.label,
      color: def.color,
      ...lookDials,
      ...(surfaces || ownAccent
        ? {
            surfaces: {
              ...(surfaces?.light || ownAccent?.light ? { light: { ...surfaces?.light, ...ownAccent?.light } } : {}),
              ...(surfaces?.dark || ownAccent?.dark ? { dark: { ...surfaces?.dark, ...ownAccent?.dark } } : {}),
            },
          }
        : {}),
    })
    applyFont(fromBase, def.font, { monoFont: def.monoFont })
    expect(fromBase.style.getPropertyValue(MONO_FONT_VARIABLE)).toBe(def.monoFont ? fontById(def.monoFont).stack : '')
    applyDisplayType(fromBase, def.display ?? null)
    applyHeadingFont(fromBase, def.heading?.font ?? null, def.heading?.weight, def.heading?.stretch)
    applyNumericFont(fromBase, def.numeric?.font ?? null, { displayOnly: def.numeric?.displayOnly, stretch: def.numeric?.stretch })
    applyDensity(fromBase, def.density)
    applyTheme(fromBase, { theme: manualTheme, scheme: 'dark', tone: themePresetTone(def) })
    applyThemeRegionTints(fromBase, def.tints)

    for (const attr of THEME_ATTRIBUTES) {
      expect(fromPreset.getAttribute(attr), `${def.id} ${attr}`).toBe(fromBase.getAttribute(attr))
    }
    expect(fromPreset.style.cssText, `${def.id} inline styles`).toBe(fromBase.style.cssText)
  }
  fromPreset.remove()
  fromBase.remove()
  expect(THEME_PRESETS.map((d) => d.id)).toEqual([...THEME_PRESET_IDS])

  // On an element: metadata + base dials + fonts + density (including density override); copyTheme carries all dials; `null` clears.
  const el = document.createElement('div')
  document.body.append(el)
  applyThemePreset(el, 'kinetic', { scheme: 'dark', color: '#7c5cf0' })
  expect(el.getAttribute('data-theme')).toBe('kinetic')
  expect(el.getAttribute('data-elevation')).toBe('soft')
  expect(el.getAttribute('data-chrome')).toBe('tactile')
  expect(el.getAttribute('data-charts')).toBe('minimal')
  expect(el.getAttribute('data-scheme')).toBe('dark')
  expect(el.getAttribute('data-font')).toBe('nunito')
  expect(el.getAttribute('data-font-numeric')).toBe('figtree')
  expect(el.getAttribute('data-type-scale')).toBe('expressive')
  expect(el.style.getPropertyValue('--density-control-md')).toBe('44px')
  expect(el.style.getPropertyValue('--radius-button')).toBe('11px')

  const poster = extendTheme('kinetic', {
    heading: { font: 'archivo', weight: 700, stretch: '80%' },
    numeric: { font: 'archivo', stretch: '108%' },
    display: { size: 'poster', weight: 800, tracking: 'tight' },
  })
  applyThemePreset(el, poster)
  const cloned = document.createElement('div')
  copyTheme(el, cloned)
  expect(cloned.style.getPropertyValue('--font-heading-stretch')).toBe('80%')
  expect(cloned.style.getPropertyValue('--font-numeric-stretch')).toBe('108%')
  expect(cloned.style.getPropertyValue('--poster-tracking')).toBe('-0.04em')
  expect(cloned.style.getPropertyValue('--poster-weight')).toBe('800')
  expect(cloned.style.getPropertyValue('--figure-size')).toBe('')
  // `displayOnly` keeps the face for display titles; `display.figure` sizes the figure of a screen, and both are copied and cleared.
  applyThemePreset(el, extendTheme(poster, { heading: { font: 'archivo', weight: 600, stretch: '118%', displayOnly: true }, display: { weight: 800, figure: 'poster' } }))
  copyTheme(el, cloned)
  expect(cloned.style.getPropertyValue('--font-heading')).toBe('initial')
  expect(cloned.style.getPropertyValue('--font-heading-stretch')).toBe('initial')
  expect(cloned.style.getPropertyValue('--font-poster')).toBe(fontById('archivo').stack)
  expect(cloned.style.getPropertyValue('--font-poster-stretch')).toBe('118%')
  expect(cloned.style.getPropertyValue('--figure-size')).toContain('clamp(')
  expect(cloned.style.getPropertyValue('--figure-weight')).toBe('800')
  applyThemePreset(el, null)
  for (const name of ['--poster-size', '--font-poster', '--font-poster-stretch', '--figure-size', '--figure-weight']) expect(el.style.getPropertyValue(name), name).toBe('')

  // `ashfall` accepts an explicit `density` override (e.g. `compact` for dense workbenches) and updates base dials even without `scheme`.
  applyThemePreset(el, 'ashfall', { density: 'compact' })
  expect(el.getAttribute('data-elevation')).toBe('hairline')
  expect(el.getAttribute('data-chrome')).toBe('quiet')
  expect(el.hasAttribute('data-charts')).toBe(false)
  expect(el.style.getPropertyValue('--density-control-md')).toBe('32px')

  applyThemePreset(el, 'kinetic', { scheme: 'dark', color: '#7c5cf0' })
  const copy = document.createElement('div')
  copyTheme(el, copy)
  expect(copy.getAttribute('data-theme')).toBe('kinetic')
  expect(copy.getAttribute('data-elevation')).toBe('soft')
  expect(copy.getAttribute('data-chrome')).toBe('tactile')
  expect(copy.getAttribute('data-charts')).toBe('minimal')

  applyThemePreset(el, null)
  expect(el.hasAttribute('data-elevation')).toBe(false)
  expect(el.hasAttribute('data-room')).toBe(false)
  expect(el.hasAttribute('data-type-scale')).toBe(false)
  expect(el.hasAttribute('data-chrome')).toBe(false)
  expect(el.hasAttribute('data-charts')).toBe(false)
  expect(el.hasAttribute('data-font')).toBe(false)
  expect(el.style.getPropertyValue('--density-control-md')).toBe('36px')
  el.remove()
})

test('extendTheme drops stale ownAccent on color change and fixed surfaces on ground override, sets its own colours of code; isThemePreset rejects malformed shapes', () => {
  const tealKinetic = extendTheme('kinetic', { id: 'teal-kinetic', label: 'Teal Kinetic', color: '#00857a' })
  expect(tealKinetic.look.ownAccent).toBeUndefined()
  const tkLight = tokensFor(themeSpec(tealKinetic), 'light').colors
  // Must compile to teal (~184°), not stay pinned to Kinetic orange (~45°).
  expect(Math.abs(((fromHex(tkLight['primary']!).h - fromHex('#00857a').h + 540) % 360) - 180)).toBeLessThan(8)
  // Keeping kinetic's own seed retains its tuned ownAccent overrides.
  const sameKinetic = extendTheme('kinetic', { id: 'same-kinetic', label: 'Same Kinetic', color: '#ff6a00' })
  expect(sameKinetic.look.ownAccent).toBeDefined()

  const tintedAshfall = extendTheme('ashfall', { id: 'tinted-ashfall', label: 'Tinted Ashfall', ground: '#1a202c' })
  expect(tintedAshfall.look.surfaces).toBeUndefined()
  const taLight = tokensFor(themeSpec(tintedAshfall), 'light').colors
  expect(taLight['paper']).not.toBe('#ffffff')

  // Own colours of code: only the roles given are written, a faint one is moved until it reads on the grounds of code,
  // and a theme without them takes away what an earlier one wrote (the toolkit's colours come back by fallback).
  const coded = extendTheme('ashfall', { id: 'coded', label: 'Coded', look: { syntax: { light: { keyword: '#7c3aed', string: '#fff5c2' }, dark: { comment: '#8b949e' } } } })
  const codedLight = tokensFor(themeSpec(coded), 'light').colors
  expect(codedLight['syntax-keyword']).toBe('#7c3aed')
  expect(codedLight['syntax-string']).not.toBe('#fff5c2')
  for (const ground of ['paper', 'paper-2', 'raised']) expect(contrast(codedLight['syntax-string']!, codedLight[ground]!)).toBeGreaterThanOrEqual(4.5)
  expect(Object.keys(codedLight).filter((key) => key.startsWith('syntax-')).sort()).toEqual(['syntax-keyword', 'syntax-string'])
  expect(Object.keys(tokensFor(themeSpec(coded), 'dark').colors).filter((key) => key.startsWith('syntax-'))).toEqual(['syntax-comment'])
  const codeStage = document.createElement('div')
  applyTheme(codeStage, { theme: themeSpec(coded), scheme: 'light' })
  expect(codeStage.style.getPropertyValue('--color-syntax-keyword')).toBe('#7c3aed')
  applyTheme(codeStage, { theme: themeSpec({ theme: 'ashfall' }), scheme: 'light' })
  expect(codeStage.style.getPropertyValue('--color-syntax-keyword')).toBe('')

  expect(isThemePreset(tealKinetic)).toBe(true)
  expect(isThemePreset([])).toBe(false)
  expect(isThemePreset({ id: 'x', color: '#00857a', look: {}, density: {} })).toBe(false)
})

test('global PALETTE_PRESETS satisfy light/dark contrast invariants and compose orthogonally with ThemePresets', () => {
  const overrides = {
    palette: 'cosmic-latte', harmony: 'tetradic', tone: null, iconPack: 'coolicons', iconVariant: 'round-filled',
    tints: { card: { role: 'primary', grade: -20, saturation: 75, material: 'frosted' } },
  } as const
  const params = new URLSearchParams(benchSearch({ theme: 'kinetic', app: 'brera' }, false, overrides))
  expect(params.get('animated')).toBe('0')
  expect(readStagePick(params)).toEqual(overrides)
  for (const spot of [null, '#c52962']) {
    const custom = { color: '#32292f', spot, tints: { menu: { role: 'spot', grade: 0, saturation: 100 } } } as const
    expect(readStagePick(new URLSearchParams(benchSearch({}, true, custom)))).toEqual(custom)
  }
  expect(readStagePick(new URLSearchParams('color=bad&harmony=bad&tone=bad&palette=bad&iconPack=constructor&tint.card=primary,x,0&tint.menu=primary,0,100,other'))).toEqual({})
  expect(PALETTE_PRESETS.map((p) => p.id)).toEqual([...PALETTE_PRESET_IDS])
  expect(new Set(PALETTE_PRESETS.map((p) => p.label)).size).toBe(PALETTE_PRESETS.length)
  const nitro = palettePresetById('nitro-orange')
  expect(nitro).toMatchObject({ label: 'Nitro Orange', color: '#ff6a00' })
  expect(themePresetById('kinetic').palettes).toContainEqual({ id: 'nitro', label: nitro.label, color: nitro.color })
  expect(paletteDef('royal-blue').label).toBe('Voltage Blue')
  const orangeAndante = extendTheme('andante', { palette: nitro.id })
  expect(orangeAndante.label).toBe('Andante')
  expect(orangeAndante.color).toBe(nitro.color)
  expect(orangeAndante.look.radii).toEqual(ANDANTE_THEME.look.radii)
  expect(orangeAndante.font).toBe(ANDANTE_THEME.font)
  expect(isPalettePresetId('cosmic-latte')).toBe(true)
  expect(palettePresetById('cosmic-latte')).toMatchObject({
    color: '#4a3528', companion: { label: 'Cosmic Latte', hex: '#fff8e7' },
  })
  expect(palettePresetById('citrus').color).toBe('#e4fd97')
  expect(palettePresetById('mulberry').color).toBe('#32292f')
  for (const scheme of ['light', 'dark'] as const) {
    expect(tokensFor(paletteDef('citrus'), scheme).colors.primary).toBe('#e4fd97')
    for (const theme of [paletteDef(nitro), themeSpec('kinetic'), themeSpec(orangeAndante), themeSpec({ theme: 'ashfall', palette: nitro.id })]) {
      const { colors } = tokensFor(theme, scheme)
      expect(colors.primary).toBe('#ffa300')
      const foreground = colors['primary-foreground']!
      for (const fill of [colors.primary!, colors['accent-hover']!, colors['accent-active']!]) {
        expect(contrast(foreground, fill)).toBeGreaterThanOrEqual(4.5)
        expect(apca(foreground, fill)).toBeGreaterThanOrEqual(LABEL_LC)
      }
    }
  }
  // An ink seed carries its action as a light sheet in dark, so that it never reads as a disabled gray.
  for (const id of ['royal-black', 'mulberry', 'cosmic-latte'] as const) {
    expect(fromHex(tokensFor(paletteDef(id), 'dark').colors.primary!).L, `${id} dark action`).toBeGreaterThan(0.85)
  }
  // A deep seed keeps its colour when dark lifts it.
  expect(fromHex(tokensFor(paletteDef('amarena'), 'dark').colors.primary!).C).toBeGreaterThan(0.15)
  const black = tokensFor(paletteDef('royal-black'), 'dark').colors
  expect(contrast(black.primary!, black.popover!)).toBeGreaterThanOrEqual(3)
  expect(paletteDef(nitro, { color: '#00857a' }).primaryFill).toBeUndefined()
  expect(themeSpec({ theme: 'kinetic', color: '#00857a' }).primaryFill).toBeUndefined()
  expect(extendTheme(orangeAndante, { color: '#00857a' }).look.primaryFill).toBeUndefined()
  expect(isPalettePresetId('unknown-palette')).toBe(false)
  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(palettePresetById('unknown-palette' as never).id).toBe('sigrid-teal')
  expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Unknown palette preset'))
  warnSpy.mockRestore()

  for (const preset of PALETTE_PRESETS) {
    expect(palettePresetById(preset.id)).toBe(preset)
    const def = paletteDef(preset.id)
    if (preset.spot) {
      expect(def.spot).toBe(preset.spot)
      expect(themeSpec(extendTheme('ashfall', { palette: preset.id })).spot).toBe(preset.spot)
      expect(themeSpec({ theme: 'ashfall', palette: preset.id, spot: null }).spot).toBe('none')
    }
    for (const scheme of ['light', 'dark'] as const) {
      const { colors } = tokensFor(def, scheme)
      expect(contrast(colors.ink!, colors.paper!), `${preset.id} ${scheme} ink/paper`).toBeGreaterThanOrEqual(LABEL_WCAG)
      expect(contrast(colors.accent!, colors.paper!), `${preset.id} ${scheme} accent/paper`).toBeGreaterThanOrEqual(3)
      // The solid action stands out from the page. Citrus and Nitro Orange are luminous seeds the owner supplied.
      if (scheme === 'dark' || !['citrus', 'nitro-orange'].includes(preset.id)) {
        expect(contrast(colors.primary!, colors.paper!), `${preset.id} ${scheme} primary/paper`).toBeGreaterThanOrEqual(3)
      }
      for (const role of ['primary', 'spot'] as const) {
        const foreground = colors[`${role}-foreground`]!
        const state = role === 'primary' ? 'accent' : 'spot'
        for (const key of [role, `${state}-hover`, `${state}-active`]) {
          expect(contrast(foreground, colors[key]!), `${preset.id} ${scheme} ${key}`).toBeGreaterThanOrEqual(4.5)
          expect(apca(foreground, colors[key]!), `${preset.id} ${scheme} ${key} APCA`).toBeGreaterThanOrEqual(LABEL_LC)
        }
      }
    }
  }

  const fromText = mapDesign('name: Hertz Mosaic\ncolors:\n  primary: "#ee1100"\n  accent: "#1199cc"\nappearance: dark-only')
  expect(fromText).toMatchObject({ name: 'hertz-mosaic', color: '#1199cc', scheme: 'dark' })
  expect(mapDesign('unrelated notes')).toBeUndefined()
  expect(new Set(styles.map(row => row[0])).size).toBe(styles.length)
  for (const [slug, color, scheme, both, material, face, tags] of styles) {
    const design = mapDesign(slug)!
    expect(design, slug).toMatchObject({ name: slug, color, scheme, both, material, face })
    expect(design.families.sort()).toEqual(tags.split(',').sort())
    const theme = extendTheme(design.theme, design.overrides)
    const def = themeSpec({ theme, color })
    for (const mode of ['light', 'dark'] as const) {
      const { colors } = tokensFor(def, mode)
      expect(contrast(colors.ink!, colors.paper!), `${slug} ${mode} label`).toBeGreaterThanOrEqual(LABEL_WCAG)
      expect(contrast(colors.accent!, colors.paper!), `${slug} ${mode} accent`).toBeGreaterThanOrEqual(3)
    }
  }

  // Brand colour override keeps the theme's native surface ladder while changing the primary seed.
  const nativeNeoDark = tokensFor(themeSpec('neotokyo'), 'dark').colors
  const brandNeo = extendTheme('neotokyo', { color: '#00857a' })
  const brandNeoDark = tokensFor(themeSpec(brandNeo), 'dark').colors
  expect(brandNeoDark.paper).toBe(nativeNeoDark.paper)
  expect(brandNeoDark.raised).toBe(nativeNeoDark.raised)
  expect(Math.abs(((fromHex(brandNeoDark.primary!).h - fromHex('#00857a').h + 540) % 360) - 180)).toBeLessThan(12)

  // Global palette override brings the palette's colour, harmony, and ground while preserving the theme's sidebar rule, typography, corners, icons, and sounds.
  const latteNeo = extendTheme('neotokyo', { palette: 'cosmic-latte' })
  expect(latteNeo.look.sidebar).toBe(themePresetById('neotokyo').look.sidebar)
  expect(extendTheme('ashfall', { palette: 'redline' }).look.sidebar).toBe(themePresetById('ashfall').look.sidebar)
  expect(latteNeo.font).toBe('plex')
  expect(latteNeo.iconPack).toBe('coolicons')
  expect(latteNeo.soundPack).toBe('telemetry')
  expect(latteNeo.look.elevation).toBe('anodized')
  expect(latteNeo.look.chrome).toBe('instrument')
  expect(latteNeo.look.radii?.md).toBe(2)
  const latteLightPaper = tokensFor(paletteDef('cosmic-latte'), 'light').colors.paper!
  const latteLightSidebar = tokensFor(paletteDef('cosmic-latte'), 'light').colors['sidebar-paper']!
  const latteNeoLight = tokensFor(themeSpec(latteNeo), 'light').colors
  expect(latteNeoLight.paper).toBe(latteLightPaper)
  expect(latteNeoLight['sidebar-paper']).toBe(latteLightSidebar)
  expect(latteNeoLight.paper).not.toBe('#f1f4f6')

  // A palette without an explicit ground tint preserves the theme's native paper and sidebar surfaces while colouring every control (including sidebar selection/accent) from palette + harmony.
  const redlineNeoDark = tokensFor(themeSpec(extendTheme('neotokyo', { palette: 'redline' })), 'dark').colors
  expect(redlineNeoDark.paper).toBe(nativeNeoDark.paper)
  expect(redlineNeoDark['sidebar-paper']).toBe(nativeNeoDark['sidebar-paper'])
  expect(redlineNeoDark['sidebar-selected-accent']).not.toBe(nativeNeoDark['sidebar-selected-accent'])

  // Explicit harmony and sound overrides compose on top of a global palette.
  const customLatteNeo = extendTheme('neotokyo', {
    palette: 'cosmic-latte',
    harmony: 'tetradic',
    soundPack: 'warm',
  })
  expect(customLatteNeo.look.harmony).toBe('tetradic')
  expect(customLatteNeo.soundPack).toBe('warm')

  // `themeSpec` and `applyThemePreset` accept `palette` directly without creating an intermediate preset.
  const marginRedline = themeSpec({ theme: 'margin', palette: 'redline' })
  expect(marginRedline.harmony).toBe('complementary')
  // Monochromatic-by-default themes (Margin, Ashfall) must unlock distinct complementary spot & harmony-2 tokens when harmony or palette is overridden.
  for (const id of THEME_PRESET_IDS) {
    const compColors = tokensFor(themeSpec({ theme: id, harmony: 'complementary' }), 'light').colors
    const compDelta = Math.abs(((fromHex(compColors.primary!).h - fromHex(compColors.spot!).h + 540) % 360) - 180)
    expect(compDelta, `${id} complementary spot hue separation`).toBeGreaterThan(90)
    expect(compColors['harmony-2'], `${id} complementary harmony-2`).not.toBe(compColors['harmony-1'])

    const redlineFromExtend = tokensFor(themeSpec(extendTheme(id, { palette: 'redline' })), 'light').colors
    const redlineDelta = Math.abs(((fromHex(redlineFromExtend.primary!).h - fromHex(redlineFromExtend.spot!).h + 540) % 360) - 180)
    expect(redlineDelta, `${id} + redline spot hue separation`).toBeGreaterThan(90)
    // Pulse Red's spot is its curated deep petrol, not the light cyan the wheel derives.
    expect(fromHex(redlineFromExtend.spot!).L, `${id} + redline spot depth`).toBeLessThan(0.56)
  }
  // Explicit `spot: null` still suppresses the derived spot even in complementary harmony.
  const explicitNoSpot = tokensFor(themeSpec({ theme: 'ashfall', harmony: 'complementary', spot: null }), 'light').colors
  expect(explicitNoSpot.spot).toBe(explicitNoSpot.primary)

  // `paletteDef` preserves preset seed and signature ground even when optional override keys are passed as `undefined`.
  const warnUndefinedSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const undefinedOverridesLatte = paletteDef('cosmic-latte', { color: undefined, ground: undefined })
  expect(warnUndefinedSpy).not.toHaveBeenCalled()
  expect(tokensFor(undefinedOverridesLatte, 'light').colors.paper).toBe(latteLightPaper)
  warnUndefinedSpy.mockRestore()

  // `themeSpec` warns once in dev when malformed `color` or `spot` strings are passed.
  const specWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  themeSpec({ theme: 'ashfall', color: 'not-a-hex', spot: 'also-bad' })
  expect(specWarnSpy).toHaveBeenCalledTimes(2)
  specWarnSpy.mockRestore()

  const stage = document.createElement('div')
  document.body.append(stage)
  applyThemePreset(stage, 'neotokyo', { scheme: 'light', palette: 'cosmic-latte' })
  expect(stage.getAttribute('data-theme')).toBe('neotokyo')
  expect(stage.style.getPropertyValue('--color-paper')).toBe(latteLightPaper)
  stage.remove()

  // Continuous OKLCH gradation (`grade`) and saturation (`saturation`) modulate accents in block without touching theme surfaces while keeping WCAG/APCA contrast.
  expect(TONE_SATURATION_RANGE).toEqual([0.4, 1.6])
  expect(TONE_GRADE_RANGE).toEqual([-0.1, 0.1])
  expect(themeTone({ saturation: 1, grade: 0 })).toBeNull()
  expect(themeTone({ saturation: 2.5, grade: -0.4 })).toEqual({ saturation: 1.6, grade: -0.1 })
  expect(toneValues({ saturation: 1.25, grade: -0.04 })).toEqual({ saturation: 1.25, grade: -0.04 })

  const customTonedNeo = extendTheme('neotokyo', { tone: { saturation: 1.3, grade: -0.05 } })
  expect(themePresetTone(customTonedNeo)).toEqual({ saturation: 1.3, grade: -0.05 })

  const extremes = [
    { saturation: 0.4, grade: -0.1 },
    { saturation: 0.4, grade: 0.1 },
    { saturation: 1.6, grade: -0.1 },
    { saturation: 1.6, grade: 0.1 },
  ] as const
  const baseSpec = themeSpec('ashfall')
  for (const scheme of ['light', 'dark'] as const) {
    const baseline = tokensFor(baseSpec, scheme).colors
    for (const tone of extremes) {
      const shifted = tokensFor(baseSpec, scheme, tone).colors
      expect(shifted.paper).toBe(baseline.paper)
      expect(shifted['sidebar-paper']).toBe(baseline['sidebar-paper'])
      expect(shifted.raised).toBe(baseline.raised)
      expect(contrast(shifted.accent!, shifted.paper!)).toBeGreaterThanOrEqual(LABEL_WCAG)
      expect(contrast(shifted['primary-foreground']!, shifted.primary!)).toBeGreaterThanOrEqual(3)
      expect(Math.abs(apca(shifted['primary-foreground']!, shifted.primary!))).toBeGreaterThanOrEqual(LABEL_LC - 0.5)
    }
  }
})

test('FRAME_PRESETS, frameById, and extendFrame cover all structural layout topologies independently of themes', () => {
  expect(FRAME_PRESETS.map((f) => f.id)).toEqual([...FRAME_IDS])
  for (const id of FRAME_IDS) {
    const def = frameById(id)
    expect(def.id).toBe(id)
  }
  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(frameById('unknown-frame' as never).id).toBe('workspace')
  expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Unknown frame id'))
  warnSpy.mockRestore()

  const baseWorkspace = frameById('workspace')
  const customWorkspace = extendFrame('workspace', { statusBar: true, measure: 'prose' })
  expect(customWorkspace).toMatchObject({ id: 'workspace', nav: 'sidebar', statusBar: true, measure: 'prose' })
  expect(baseWorkspace.statusBar).toBe(false)
  expect(baseWorkspace.measure).toBe('full')

  expect(frameById('spaces')).toMatchObject({ id: 'spaces', shell: 'line', top: 'none', nav: 'rail-sidebar', statusBar: false, ground: 'paper', measure: 'full' })
})

test('row actions and summaries follow a theme, propagate to portals and allow independent overrides', () => {
  const host = document.createElement('div')
  const portal = document.createElement('div')
  const read = (el: HTMLElement) => [el.getAttribute('data-row-actions'), el.getAttribute('data-summary-when')]
  applyThemePreset(host, ASHFALL_THEME, { scheme: 'light' })
  expect(read(host)).toEqual(['contextual', null])
  copyTheme(host, portal)
  expect(read(portal)).toEqual(['contextual', null])
  applyThemePreset(host, MERIDIAN_THEME, { scheme: 'dark' })
  expect(read(host)).toEqual([null, 'closed'])
  copyTheme(host, portal)
  expect(read(portal)).toEqual([null, 'closed'])
  applyThemePreset(host, extendTheme(ASHFALL_THEME, { look: { rowActions: 'visible', summaryWhen: 'closed' } }))
  expect(read(host)).toEqual([null, 'closed'])
  applyThemePreset(host, extendTheme(MERIDIAN_THEME, { look: { rowActions: 'contextual', summaryWhen: 'always' } }))
  expect(read(host)).toEqual(['contextual', null])
  applyThemePreset(host, null)
  expect(read(host)).toEqual([null, null])
  const pick = colorPalette({ id: 'quiet', label: 'Quiet', color: '#086bff', rowActions: 'contextual', summaryWhen: 'closed' })
  expect(tokensFor(pick, 'light').attributes).toMatchObject({ 'data-row-actions': 'contextual', 'data-summary-when': 'closed' })
})

test('generic navMark and navCounts dials emit, copy, and clear theme attributes across presets and custom palettes', () => {
  expect(THEME_NAV_MARKS).toEqual(['bar', 'edge', 'none'])
  expect(THEME_NAV_COUNTS).toEqual(['pill', 'plain'])
  expect(DEFAULT_NAV_MARK).toBe('bar')
  expect(DEFAULT_NAV_COUNTS).toBe('pill')
  expect(isThemeNavMark('edge')).toBe(true)
  expect(isThemeNavMark('unknown')).toBe(false)
  expect(isThemeNavCounts('plain')).toBe(true)
  expect(isThemeNavCounts('unknown')).toBe(false)

  expect(THEME_ATTRIBUTES).toContain('data-nav-mark')
  expect(THEME_ATTRIBUTES).toContain('data-nav-counts')

  const defaultPal = colorPalette({ id: 'def', label: 'Default', color: '#006398' })
  expect(tokensFor(defaultPal, 'light').attributes['data-nav-mark']).toBeUndefined()
  expect(tokensFor(defaultPal, 'light').attributes['data-nav-counts']).toBeUndefined()

  const edgePlainPal = colorPalette({ id: 'edge-plain', label: 'Edge Plain', color: '#086bff', navMark: 'edge', navCounts: 'plain' })
  expect(tokensFor(edgePlainPal, 'light').attributes['data-nav-mark']).toBe('edge')
  expect(tokensFor(edgePlainPal, 'light').attributes['data-nav-counts']).toBe('plain')

  const noneMarkPal = colorPalette({ id: 'none-mark', label: 'No Mark', color: '#3b6ef5', navMark: 'none' })
  expect(tokensFor(noneMarkPal, 'dark').attributes['data-nav-mark']).toBe('none')

  const host = document.createElement('div')
  const portal = document.createElement('div')
  applyThemePreset(host, MERIDIAN_THEME, { scheme: 'light' })
  expect(host.getAttribute('data-nav-mark')).toBe('edge')
  expect(host.getAttribute('data-nav-counts')).toBe('plain')

  copyTheme(host, portal)
  expect(portal.getAttribute('data-nav-mark')).toBe('edge')
  expect(portal.getAttribute('data-nav-counts')).toBe('plain')

  const ashEdge = extendTheme(ASHFALL_THEME, { look: { navMark: 'edge' } })
  applyThemePreset(host, ashEdge, { scheme: 'dark' })
  expect(host.getAttribute('data-nav-mark')).toBe('edge')
  expect(host.getAttribute('data-nav-counts')).toBe('plain')

  applyThemePreset(host, VELINA_THEME, { scheme: 'light' })
  expect(host.getAttribute('data-nav-mark')).toBeNull()
  expect(host.getAttribute('data-nav-counts')).toBe('plain')

  applyThemePreset(host, MERIDIAN_THEME)
  expect(host.getAttribute('data-nav-mark')).toBe('edge')
  expect(host.getAttribute('data-nav-counts')).toBe('plain')

  applyThemePreset(host, null)
  expect(host.getAttribute('data-nav-mark')).toBeNull()
  expect(host.getAttribute('data-nav-counts')).toBeNull()
})

test('every theme preset declares predefined regional tints and supports extendTheme + applyThemePreset + copyTheme overrides', () => {
  expect(themeTints('ashfall')).toEqual({
    sidebar: 'classic',
    titleBar: 'classic',
    menu: 'classic',
    toolbar: 'classic',
    statusBar: 'classic',
    card: 'classic',
  })
  expect(themeTints('neotokyo').sidebar).toMatchObject({ role: 'primary', shade: 'soft' })
  expect(themeTints('kinetic').sidebar).toMatchObject({ role: 'surface', shade: 'lighter' })

  const customized = extendTheme('ashfall', {
    tints: {
      sidebar: 'darker',
      menu: { role: 'spot', grade: -20, saturation: 145, material: 'glass' },
    },
  })
  expect(themeTints(customized).sidebar).toBe('darker')
  expect(themeTints(customized).menu).toEqual({ role: 'spot', grade: -20, saturation: 145, material: 'glass' })
  expect(themeTints(customized).titleBar).toBe('classic')

  const host = document.createElement('div')
  const portal = document.createElement('div')
  applyThemePreset(host, customized, { scheme: 'light' })
  expect(host.getAttribute('data-region-tints')).toBe('sidebar menu')
  expect(host.getAttribute('data-region-materials')).toBe('menu')
  expect(host.style.getPropertyValue('--region-sidebar-paper-l')).toContain('--color-tint-surface-dark')
  expect(host.style.getPropertyValue('--region-menu-paper-l')).toContain('--color-tint-spot-light')

  copyTheme(host, portal)
  expect(portal.getAttribute('data-region-tints')).toBe('sidebar menu')
  expect(portal.getAttribute('data-region-materials')).toBe('menu')
  expect(portal.style.getPropertyValue('--region-menu-filter')).toBe('var(--surface-glass-filter)')
  expect(portal.style.getPropertyValue('--region-sidebar-paper-l')).toBe(host.style.getPropertyValue('--region-sidebar-paper-l'))

  applyThemePreset(host, null)
  expect(host.getAttribute('data-region-tints')).toBeNull()
  expect(host.getAttribute('data-region-materials')).toBeNull()
  expect(host.style.getPropertyValue('--region-menu-filter')).toBe('')
  expect(host.style.getPropertyValue('--region-sidebar-paper-l')).toBe('')
})
