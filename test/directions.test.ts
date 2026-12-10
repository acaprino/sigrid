import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, test } from 'vitest'
import {
  DIRECTIONS,
  DIRECTION_IDS,
  DirectionProvider,
  MONO_FONT_VARIABLE,
  PROFILES,
  THEME_ATTRIBUTES,
  TOUCH_TARGET,
  WritingDirectionProvider,
  applyDensity,
  applyDirection,
  applyFont,
  applyHeadingFont,
  applyNumericFont,
  applyTheme,
  colorTheme,
  copyTheme,
  directionById,
  directionFrame,
  directionProfile,
  directionSounds,
  directionTheme,
  directionThemes,
  directionTone,
  fontById,
  profileMotion,
  profileTone,
  tokensFor,
} from '../src'
import { root, walk } from './helpers'

const css = readFileSync(`${root}src/styles/theme.css`, 'utf8')

test('every direction is a pure declarative preset over the base engine with zero direction-specific CSS or component branches', () => {
  // D3: WritingDirectionProvider replaces DirectionProvider while keeping the alias for one version.
  expect(DirectionProvider).toBe(WritingDirectionProvider)

  // Axiom 1: zero style-direction selectors in theme.css — every visual trait comes from generic base-engine dials.
  const directionCssMatches = [...css.matchAll(/\[data-direction="([^"]+)"\]/g)].map((m) => m[1]!)
  expect(directionCssMatches.every((val) => val === 'left' || val === 'right')).toBe(true)

  // Axiom 2: zero direction-name branches inside base components or helpers (`src/` outside preset tables).
  const dirBranch = /direction\s*={2,3}\s*['"](dreamdiver|neotokyo|desk|kinetic|clean)['"]/
  const branchOffenders = walk(join(root, 'src'))
    .map((file) => relative(root, file).replaceAll('\\', '/'))
    .filter((rel) => rel.endsWith('.ts') || rel.endsWith('.tsx'))
    .filter((rel) => dirBranch.test(readFileSync(join(root, rel), 'utf8')))
  expect(branchOffenders).toEqual([])

  // `kinetic` states its own ladder and base dials; `clean` uses hairline/airy/editorial/quiet; `dreamdiver` uses FrameDef flags.
  const kinetic = directionTheme({ direction: 'kinetic' })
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
  expect(directionById('kinetic').density.control.md).toBe(44)

  const clean = directionTheme({ direction: 'clean' })
  const cleanLight = tokensFor(clean, 'light').colors as Record<string, string>
  const cleanDark = tokensFor(clean, 'dark').colors as Record<string, string>
  expect([cleanLight['paper'], cleanLight['raised'], cleanDark['paper'], cleanDark['raised']]).toEqual(['#ffffff', '#ffffff', '#111214', '#18191d'])
  expect(tokensFor(clean, 'light').attributes).toMatchObject({
    'data-elevation': 'hairline',
    'data-room': 'airy',
    'data-type-scale': 'editorial',
    'data-chrome': 'quiet',
  })
  expect(directionById('clean').density.control.md).toBe(36)
  expect(directionById('clean').font).toBe('inter')
  expect(directionById('clean').iconPack).toBe('lucide')
  expect(directionFrame('clean').top).toBe('menu')

  const dd = directionTheme({ direction: 'dreamdiver' })
  expect(dd.keys).toBe('boxed')
  expect(dd.tabs).toBe('bold')
  expect(dd.statusStrip).toBe('tall')
  expect(dd.room).toBe('compact')
  expect(dd.radii?.chip).toBe(4)
  expect(directionById('dreamdiver').density.control.md).toBe(32)
  expect(directionById('dreamdiver').font).toBe('system')
  expect(directionFrame('dreamdiver')).toMatchObject({ shell: 'sheet', secondaryDock: 'sidebar', tabSeparator: false, tabIcons: false })
  expect(directionById('dreamdiver').motion).toEqual({ ease: 'fluent', pace: 0.9 })

  // «Calm» is a position of the dials, not a look: every direction starts from one profile and may take another.
  expect(PROFILES.map((profile) => profile.id)).toEqual(['calm', 'balanced', 'vivid'])
  expect(directionProfile('neotokyo')).toBe('vivid')
  expect(profileTone('balanced')).toBeNull()
  expect(profileMotion('calm').preset).toBe('quiet')

  // Axiom 3: every direction is 100% reproducible using only base-engine APIs (`colorTheme`, `applyTheme`, `applyFont`, `applyDensity`).
  const fromDirection = document.createElement('div')
  const fromBase = document.createElement('div')
  document.body.append(fromDirection, fromBase)
  for (const def of DIRECTIONS) {
    // An unknown or missing colour is the direction's own seed, and every direction has its frame, sounds and preset themes.
    expect(directionTheme({ direction: def.id, color: 'teal' })).toEqual(directionTheme({ direction: def.id }))
    expect(directionFrame(def.id)).toEqual(def.frame)
    expect(directionSounds(def.id)).not.toBeNull()
    const presets = directionThemes(def.id)
    expect(presets.length).toBe(def.themes.length)
    expect(presets.length).toBeGreaterThanOrEqual(4)
    expect(def.density.row.height).toBeLessThanOrEqual(72)
    expect(TOUCH_TARGET).toBe(44)

    // Compare DOM state of `applyDirection` vs calling only base APIs with `def.look`, `def.density`, `def.font`.
    applyDirection(fromDirection, def.id, { scheme: 'dark' })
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
    applyTheme(fromBase, { theme: manualTheme, scheme: 'dark', tone: directionTone(def.id) })

    for (const attr of THEME_ATTRIBUTES) {
      if (attr === 'data-direction') continue
      expect(fromDirection.getAttribute(attr), `${def.id} ${attr}`).toBe(fromBase.getAttribute(attr))
    }
    expect(fromDirection.style.cssText, `${def.id} inline styles`).toBe(fromBase.style.cssText)
  }
  fromDirection.remove()
  fromBase.remove()
  expect(DIRECTIONS.map((d) => d.id)).toEqual([...DIRECTION_IDS])

  // On an element: metadata + base dials + fonts + density (including density override); copyTheme carries all dials; `null` clears.
  const el = document.createElement('div')
  document.body.append(el)
  applyDirection(el, 'kinetic', { scheme: 'dark', color: '#7c5cf0' })
  expect(el.getAttribute('data-direction')).toBe('kinetic')
  expect(el.getAttribute('data-elevation')).toBe('soft')
  expect(el.getAttribute('data-chrome')).toBe('tactile')
  expect(el.getAttribute('data-charts')).toBe('minimal')
  expect(el.getAttribute('data-scheme')).toBe('dark')
  expect(el.getAttribute('data-font')).toBe('figtree')
  expect(el.style.getPropertyValue('--density-control-md')).toBe('44px')
  expect(el.style.getPropertyValue('--radius-button')).toBe('12px')

  // D4: `clean` accepts an explicit `density` override (e.g. `compact` for dense workbenches) and updates base dials even without `scheme`.
  applyDirection(el, 'clean', { density: 'compact' })
  expect(el.getAttribute('data-direction')).toBe('clean')
  expect(el.getAttribute('data-elevation')).toBe('hairline')
  expect(el.getAttribute('data-chrome')).toBe('quiet')
  expect(el.hasAttribute('data-charts')).toBe(false)
  expect(el.style.getPropertyValue('--density-control-md')).toBe('32px')

  applyDirection(el, 'kinetic', { scheme: 'dark', color: '#7c5cf0' })
  const copy = document.createElement('div')
  copyTheme(el, copy)
  expect(copy.getAttribute('data-direction')).toBe('kinetic')
  expect(copy.getAttribute('data-elevation')).toBe('soft')
  expect(copy.getAttribute('data-chrome')).toBe('tactile')
  expect(copy.getAttribute('data-charts')).toBe('minimal')

  applyDirection(el, null)
  expect(el.hasAttribute('data-direction')).toBe(false)
  expect(el.hasAttribute('data-elevation')).toBe(false)
  expect(el.hasAttribute('data-room')).toBe(false)
  expect(el.hasAttribute('data-type-scale')).toBe(false)
  expect(el.hasAttribute('data-chrome')).toBe(false)
  expect(el.hasAttribute('data-charts')).toBe(false)
  expect(el.hasAttribute('data-font')).toBe(false)
  expect(el.style.getPropertyValue('--density-control-md')).toBe('36px')
  el.remove()
})
