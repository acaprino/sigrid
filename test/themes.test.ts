import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, test } from 'vitest'
import {
  ASHFALL_THEME,
  DirectionProvider,
  MONO_FONT_VARIABLE,
  PROFILES,
  THEME_ATTRIBUTES,
  THEME_PRESETS,
  THEME_PRESET_IDS,
  TOUCH_TARGET,
  WritingDirectionProvider,
  applyDensity,
  applyFont,
  applyHeadingFont,
  applyNumericFont,
  applyTheme,
  applyThemePreset,
  colorPalette,
  copyTheme,
  defineTheme,
  extendTheme,
  fontById,
  fromHex,
  isThemePreset,
  profileMotion,
  profileTone,
  themeFrame,
  themePalettes,
  themePresetById,
  themePresetTone,
  themeProfile,
  themeSounds,
  themeSpec,
  tokensFor,
} from '../src'
import { root, walk } from './helpers'

const css = readFileSync(`${root}src/styles/theme.css`, 'utf8')

test('every theme preset is pure declarative data over the base engine with zero theme-specific CSS or component branches', () => {
  // WritingDirectionProvider replaces DirectionProvider while keeping the alias for one version.
  expect(DirectionProvider).toBe(WritingDirectionProvider)

  // Axiom 1: zero archetype/ambient/theme-name selectors in theme.css — every visual trait comes from generic base-engine dials.
  expect(css).not.toMatch(/\[data-archetype=/)
  expect(css).not.toMatch(/\[data-ambient=/)
  expect(css).not.toMatch(/\[data-theme="(dreamdiver|neotokyo|margin|desk|kinetic|ashfall|clean)"\]/)

  // Axiom 2: zero theme-name branches inside base components or helpers (`src/` outside preset tables).
  const themeBranch = /(?:theme|direction|archetype|ambient)\s*={2,3}\s*['"](dreamdiver|neotokyo|margin|desk|kinetic|ashfall|clean)['"]/
  const branchOffenders = walk(join(root, 'src'))
    .map((file) => relative(root, file).replaceAll('\\', '/'))
    .filter((rel) => rel.endsWith('.ts') || rel.endsWith('.tsx'))
    .filter((rel) => rel !== 'src/sounds.ts')
    .filter((rel) => themeBranch.test(readFileSync(join(root, rel), 'utf8')))
  expect(branchOffenders).toEqual([])

  // `kinetic` states its own ladder and base dials; `ashfall` uses hairline/airy/editorial/quiet; `dreamdiver` uses FrameDef flags.
  const kinetic = themeSpec({ theme: 'kinetic' })
  const light = tokensFor(kinetic, 'light').colors as Record<string, string>
  const dark = tokensFor(kinetic, 'dark').colors as Record<string, string>
  expect([light['paper'], light['raised'], dark['paper'], dark['raised']]).toEqual(['#f4f5f7', '#ffffff', '#161719', '#212224'])
  expect(tokensFor(kinetic, 'light').shape['--radius-lg']).toBe('20px')
  expect(tokensFor(kinetic, 'light').attributes).toMatchObject({
    'data-elevation': 'soft',
    'data-room': 'compact',
    'data-type-scale': 'expressive',
    'data-chrome': 'tactile',
    'data-charts': 'minimal',
  })
  expect(themePresetById('kinetic').density.control.md).toBe(44)

  const ashfall = themeSpec({ theme: 'ashfall' })
  const ashLight = tokensFor(ashfall, 'light').colors as Record<string, string>
  const ashDark = tokensFor(ashfall, 'dark').colors as Record<string, string>
  expect([ashLight['paper'], ashLight['raised'], ashDark['paper'], ashDark['raised']]).toEqual(['#ffffff', '#ffffff', '#111214', '#18191d'])
  expect(tokensFor(ashfall, 'light').attributes).toMatchObject({
    'data-elevation': 'hairline',
    'data-room': 'airy',
    'data-type-scale': 'editorial',
    'data-chrome': 'quiet',
  })
  expect(themePresetById('ashfall').density.control.md).toBe(36)
  expect(themePresetById('ashfall').font).toBe('inter')
  expect(themePresetById('ashfall').iconPack).toBe('lucide')
  expect(themeFrame('ashfall')).toMatchObject({ top: 'menu', nav: 'sidebar', bar: 'regular', searchBar: 'inset' })

  const dd = themeSpec({ theme: 'dreamdiver' })
  expect(dd.keys).toBe('boxed')
  expect(dd.tabs).toBe('bold')
  expect(dd.statusStrip).toBe('tall')
  expect(dd.room).toBe('compact')
  expect(dd.radii?.chip).toBe(4)
  expect(themePresetById('dreamdiver').density.control.md).toBe(32)
  expect(themePresetById('dreamdiver').font).toBe('system')
  expect(themeFrame('dreamdiver')).toMatchObject({ shell: 'sheet', secondaryDock: 'sidebar', tabSeparator: false, tabIcons: false })
  expect(themePresetById('dreamdiver').motion).toEqual({ ease: 'fluent', pace: 0.9 })

  // `extendTheme` and `defineTheme` derive custom complete themes cleanly while preserving all inherited dials.
  const branded = extendTheme(ASHFALL_THEME, {
    id: 'harbor',
    label: 'Harbor',
    color: '#00857a',
    harmony: 'complementary',
    density: 'compact',
    frame: { statusBar: true },
  })
  expect(branded.id).toBe('harbor')
  expect(branded.color).toBe('#00857a')
  expect(branded.look.harmony).toBe('complementary')
  expect(branded.density.control.md).toBe(32)
  expect(branded.frame.statusBar).toBe(true)
  expect(branded.frame.searchBar).toBe('inset')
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
    // An unknown or missing colour is the theme's own seed, and every theme has its frame, sounds and curated palettes.
    expect(themeSpec({ theme: def, color: 'teal' })).toEqual(themeSpec({ theme: def }))
    expect(themeFrame(def)).toEqual(def.frame)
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
    applyFont(fromBase, def.font)
    applyHeadingFont(fromBase, def.heading ? def.heading.font : null, def.heading?.weight)
    applyNumericFont(fromBase, def.numeric ? def.numeric.font : null)
    if (def.monoFont) fromBase.style.setProperty(MONO_FONT_VARIABLE, fontById(def.monoFont).stack)
    else fromBase.style.removeProperty(MONO_FONT_VARIABLE)
    applyDensity(fromBase, def.density)
    applyTheme(fromBase, { theme: manualTheme, scheme: 'dark', tone: themePresetTone(def) })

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
  expect(el.getAttribute('data-font')).toBe('figtree')
  expect(el.style.getPropertyValue('--density-control-md')).toBe('44px')
  expect(el.style.getPropertyValue('--radius-button')).toBe('12px')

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

test('extendTheme drops stale ownAccent on color change and fixed surfaces on ground override; isThemePreset rejects malformed shapes', () => {
  const tealKinetic = extendTheme('kinetic', { id: 'teal-kinetic', label: 'Teal Kinetic', color: '#00857a' })
  expect(tealKinetic.look.ownAccent).toBeUndefined()
  const tkLight = tokensFor(themeSpec(tealKinetic), 'light').colors
  // Must compile to teal (~184°), not stay pinned to Kinetic orange (~43°).
  expect(Math.abs(((fromHex(tkLight['primary']!).h - fromHex('#00857a').h + 540) % 360) - 180)).toBeLessThan(8)
  // Keeping kinetic's own seed retains its tuned ownAccent overrides.
  const sameKinetic = extendTheme('kinetic', { id: 'same-kinetic', label: 'Same Kinetic', color: '#d14500' })
  expect(sameKinetic.look.ownAccent).toBeDefined()

  const tintedAshfall = extendTheme('ashfall', { id: 'tinted-ashfall', label: 'Tinted Ashfall', ground: '#1a202c' })
  expect(tintedAshfall.look.surfaces).toBeUndefined()
  const taLight = tokensFor(themeSpec(tintedAshfall), 'light').colors
  expect(taLight['paper']).not.toBe('#ffffff')

  expect(isThemePreset(tealKinetic)).toBe(true)
  expect(isThemePreset([])).toBe(false)
  expect(isThemePreset({ id: 'x', color: '#00857a', look: {}, frame: {}, density: {} })).toBe(false)
})
