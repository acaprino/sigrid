import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, test } from 'vitest'
import {
  ARCHETYPES,
  ARCHETYPE_IDS,
  DirectionProvider,
  MONO_FONT_VARIABLE,
  PROFILES,
  THEME_ATTRIBUTES,
  TOUCH_TARGET,
  WritingDirectionProvider,
  applyDensity,
  applyArchetype,
  applyFont,
  applyHeadingFont,
  applyNumericFont,
  applyTheme,
  colorTheme,
  copyTheme,
  archetypeById,
  archetypeFrame,
  archetypeProfile,
  archetypeSounds,
  archetypeTheme,
  archetypeThemes,
  archetypeTone,
  fontById,
  profileMotion,
  profileTone,
  tokensFor,
} from '../src'
import { root, walk } from './helpers'

const css = readFileSync(`${root}src/styles/theme.css`, 'utf8')

test('every archetype is a pure declarative preset over the base engine with zero direction-specific CSS or component branches', () => {
  // D3: WritingDirectionProvider replaces DirectionProvider while keeping the alias for one version.
  expect(DirectionProvider).toBe(WritingDirectionProvider)

  // Axiom 1: zero style-direction selectors in theme.css — every visual trait comes from generic base-engine dials.
  const directionCssMatches = [...css.matchAll(/\[data-archetype="([^"]+)"\]/g)].map((m) => m[1]!)
  expect(directionCssMatches.every((val) => val === 'left' || val === 'right')).toBe(true)

  // Axiom 2: zero direction-name branches inside base components or helpers (`src/` outside preset tables).
  const dirBranch = /direction\s*={2,3}\s*['"](dreamdiver|neotokyo|desk|kinetic|clean)['"]/
  const branchOffenders = walk(join(root, 'src'))
    .map((file) => relative(root, file).replaceAll('\\', '/'))
    .filter((rel) => rel.endsWith('.ts') || rel.endsWith('.tsx'))
    .filter((rel) => dirBranch.test(readFileSync(join(root, rel), 'utf8')))
  expect(branchOffenders).toEqual([])

  // `kinetic` states its own ladder and base dials; `clean` uses hairline/airy/editorial/quiet; `dreamdiver` uses FrameDef flags.
  const kinetic = archetypeTheme({ archetype: 'kinetic' })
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
  expect(archetypeById('kinetic').density.control.md).toBe(44)

  const clean = archetypeTheme({ archetype: 'clean' })
  const cleanLight = tokensFor(clean, 'light').colors as Record<string, string>
  const cleanDark = tokensFor(clean, 'dark').colors as Record<string, string>
  expect([cleanLight['paper'], cleanLight['raised'], cleanDark['paper'], cleanDark['raised']]).toEqual(['#ffffff', '#ffffff', '#111214', '#18191d'])
  expect(tokensFor(clean, 'light').attributes).toMatchObject({
    'data-elevation': 'hairline',
    'data-room': 'airy',
    'data-type-scale': 'editorial',
    'data-chrome': 'quiet',
  })
  expect(archetypeById('clean').density.control.md).toBe(36)
  expect(archetypeById('clean').font).toBe('inter')
  expect(archetypeById('clean').iconPack).toBe('lucide')
  expect(archetypeFrame('clean')).toMatchObject({ top: 'menu', nav: 'sidebar', bar: 'regular', searchBar: 'inset' })

  const dd = archetypeTheme({ archetype: 'dreamdiver' })
  expect(dd.keys).toBe('boxed')
  expect(dd.tabs).toBe('bold')
  expect(dd.statusStrip).toBe('tall')
  expect(dd.room).toBe('compact')
  expect(dd.radii?.chip).toBe(4)
  expect(archetypeById('dreamdiver').density.control.md).toBe(32)
  expect(archetypeById('dreamdiver').font).toBe('system')
  expect(archetypeFrame('dreamdiver')).toMatchObject({ shell: 'sheet', secondaryDock: 'sidebar', tabSeparator: false, tabIcons: false })
  expect(archetypeById('dreamdiver').motion).toEqual({ ease: 'fluent', pace: 0.9 })

  // «Calm» is a position of the dials, not a look: every archetype starts from one profile and may take another.
  expect(PROFILES.map((profile) => profile.id)).toEqual(['calm', 'balanced', 'vivid'])
  expect(archetypeProfile('neotokyo')).toBe('vivid')
  expect(profileTone('balanced')).toBeNull()
  expect(profileMotion('calm').preset).toBe('quiet')

  // Axiom 3: every archetype is 100% reproducible using only base-engine APIs (`colorTheme`, `applyTheme`, `applyFont`, `applyDensity`).
  const fromDirection = document.createElement('div')
  const fromBase = document.createElement('div')
  document.body.append(fromDirection, fromBase)
  for (const def of ARCHETYPES) {
    // An unknown or missing colour is the archetype's own seed, and every archetype has its frame, sounds and preset themes.
    expect(archetypeTheme({ archetype: def.id, color: 'teal' })).toEqual(archetypeTheme({ archetype: def.id }))
    expect(archetypeFrame(def.id)).toEqual(def.frame)
    expect(archetypeSounds(def.id)).not.toBeNull()
    const presets = archetypeThemes(def.id)
    expect(presets.length).toBe(def.themes.length)
    expect(presets.length).toBeGreaterThanOrEqual(4)
    expect(def.density.row.height).toBeLessThanOrEqual(72)
    expect(TOUCH_TARGET).toBe(44)

    // Compare DOM state of `applyArchetype` vs calling only base APIs with `def.look`, `def.density`, `def.font`.
    applyArchetype(fromDirection, def.id, { scheme: 'dark' })
    const { ownAccent, surfaces, ...lookDials } = def.look
    const manualTheme = colorTheme({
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
    applyTheme(fromBase, { theme: manualTheme, scheme: 'dark', tone: archetypeTone(def.id) })

    for (const attr of THEME_ATTRIBUTES) {
      if (attr === 'data-archetype') continue
      expect(fromDirection.getAttribute(attr), `${def.id} ${attr}`).toBe(fromBase.getAttribute(attr))
    }
    expect(fromDirection.style.cssText, `${def.id} inline styles`).toBe(fromBase.style.cssText)
  }
  fromDirection.remove()
  fromBase.remove()
  expect(ARCHETYPES.map((d) => d.id)).toEqual([...ARCHETYPE_IDS])

  // On an element: metadata + base dials + fonts + density (including density override); copyTheme carries all dials; `null` clears.
  const el = document.createElement('div')
  document.body.append(el)
  applyArchetype(el, 'kinetic', { scheme: 'dark', color: '#7c5cf0' })
  expect(el.getAttribute('data-archetype')).toBe('kinetic')
  expect(el.getAttribute('data-elevation')).toBe('soft')
  expect(el.getAttribute('data-chrome')).toBe('tactile')
  expect(el.getAttribute('data-charts')).toBe('minimal')
  expect(el.getAttribute('data-scheme')).toBe('dark')
  expect(el.getAttribute('data-font')).toBe('figtree')
  expect(el.style.getPropertyValue('--density-control-md')).toBe('44px')
  expect(el.style.getPropertyValue('--radius-button')).toBe('12px')

  // D4: `clean` accepts an explicit `density` override (e.g. `compact` for dense workbenches) and updates base dials even without `scheme`.
  applyArchetype(el, 'clean', { density: 'compact' })
  expect(el.getAttribute('data-archetype')).toBe('clean')
  expect(el.getAttribute('data-elevation')).toBe('hairline')
  expect(el.getAttribute('data-chrome')).toBe('quiet')
  expect(el.hasAttribute('data-charts')).toBe(false)
  expect(el.style.getPropertyValue('--density-control-md')).toBe('32px')

  applyArchetype(el, 'kinetic', { scheme: 'dark', color: '#7c5cf0' })
  const copy = document.createElement('div')
  copyTheme(el, copy)
  expect(copy.getAttribute('data-archetype')).toBe('kinetic')
  expect(copy.getAttribute('data-elevation')).toBe('soft')
  expect(copy.getAttribute('data-chrome')).toBe('tactile')
  expect(copy.getAttribute('data-charts')).toBe('minimal')

  applyArchetype(el, null)
  expect(el.hasAttribute('data-archetype')).toBe(false)
  expect(el.hasAttribute('data-elevation')).toBe(false)
  expect(el.hasAttribute('data-room')).toBe(false)
  expect(el.hasAttribute('data-type-scale')).toBe(false)
  expect(el.hasAttribute('data-chrome')).toBe(false)
  expect(el.hasAttribute('data-charts')).toBe(false)
  expect(el.hasAttribute('data-font')).toBe(false)
  expect(el.style.getPropertyValue('--density-control-md')).toBe('36px')
  el.remove()
})
