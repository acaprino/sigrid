import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { DIRECTIONS, DIRECTION_IDS, DirectionProvider, TOUCH_TARGET, WritingDirectionProvider, applyDirection, colorTheme, copyTheme, PROFILES, directionById, directionFrame, directionProfile, directionSignature, directionSounds, profileMotion, profileTone, directionTheme, tokensFor } from '../src'
import { root } from './helpers'

const css = readFileSync(`${root}src/styles/theme.css`, 'utf8')

test('a direction is one preset over one base: with none the toolkit draws as it is, and each restates only its physics', () => {
  // D3: WritingDirectionProvider replaces DirectionProvider while keeping the alias for one version.
  expect(DirectionProvider).toBe(WritingDirectionProvider)

  // `kinetic` states its own ladder and, with its own colour, its accent; `clean` keeps the engine's neutral grays.
  const kinetic = directionTheme({ direction: 'kinetic' })
  const light = tokensFor(kinetic, 'light').colors as Record<string, string>
  const dark = tokensFor(kinetic, 'dark').colors as Record<string, string>
  expect([light['paper'], light['raised'], dark['paper'], dark['raised']]).toEqual(['#f4f5f7', '#ffffff', '#161719', '#212224'])
  expect(tokensFor(kinetic, 'light').shape['--radius-lg']).toBe('20px')
  expect(directionById('kinetic').density.control.md).toBe(44)
  const clean = directionTheme({ direction: 'clean' })
  const cleanLight = tokensFor(clean, 'light').colors as Record<string, string>
  const cleanDark = tokensFor(clean, 'dark').colors as Record<string, string>
  expect([cleanLight['paper'], cleanLight['raised'], cleanDark['paper'], cleanDark['raised']]).toEqual(['#ffffff', '#ffffff', '#111214', '#18191d'])
  expect(directionById('clean').density.control.md).toBe(36)
  expect(directionById('clean').font).toBe('inter')
  expect(directionById('clean').iconPack).toBe('lucide')
  expect(directionFrame('clean').top).toBe('none')
  // `dreamdiver` (suite desktop direction, hosted natively by Imago): slate-tinted ground (#1a202c), compact density, system font, boxed keys, bold tabs, tall status strip, 4px chips, sheet frame.
  const dd = directionTheme({ direction: 'dreamdiver' })
  expect(dd.keys).toBe('boxed')
  expect(dd.tabs).toBe('bold')
  expect(dd.statusStrip).toBe('tall')
  expect(dd.radii?.chip).toBe(4)
  expect(directionById('dreamdiver').density.control.md).toBe(32)
  expect(directionById('dreamdiver').font).toBe('system')
  expect(directionFrame('dreamdiver').shell).toBe('sheet')
  expect(directionById('dreamdiver').motion).toEqual({ ease: 'fluent', pace: 0.9 })

  // «Calm» is a position of the dials, not a look: every direction starts from one profile and may take another.
  expect(PROFILES.map((profile) => profile.id)).toEqual(['calm', 'balanced', 'vivid'])
  expect(directionProfile('neotokyo')).toBe('vivid')
  expect(profileTone('balanced')).toBeNull()
  expect(profileMotion('calm').preset).toBe('quiet')

  for (const def of DIRECTIONS) {
    // An unknown or missing colour is the direction's own seed, and every direction has its block, frame and sounds.
    expect(directionTheme({ direction: def.id, color: 'teal' })).toEqual(directionTheme({ direction: def.id }))
    expect(directionFrame(def.id)).toEqual(def.frame)
    // Each has a signature: what it is known by, where its places stand wide and narrow, its screens, what it leaves out.
    const signature = directionSignature(def.id)
    expect(signature).toBe(def.signature)
    expect(signature.traits.length).toBeGreaterThanOrEqual(3)
    expect(signature.traits.length).toBeLessThanOrEqual(4)
    for (const line of [signature.wide, signature.narrow, signature.content, ...signature.avoids]) expect(line.length).toBeGreaterThan(0)
    expect(directionSounds(def.id)).not.toBeNull()
    expect(css).toContain(`[data-direction="${def.id}"],`)
    // No direction asks for a row under a finger's reach once the pointer is coarse: the floor is the stylesheet's.
    expect(def.density.row.height).toBeLessThanOrEqual(72)
    expect(TOUCH_TARGET).toBe(44)
  }
  expect(DIRECTIONS.map((d) => d.id)).toEqual([...DIRECTION_IDS])

  // The frame is part of a direction, wide and narrow: no two directions draw the same one.
  const forms = DIRECTIONS.map((d) => `${d.frame.shell}/${d.frame.top}/${d.frame.nav}/${d.frame.measure}/${d.frame.narrow ?? 'tabs'}/${d.frame.narrowStatus ? 'status' : 'plain'}`)
  expect(new Set(forms).size).toBe(DIRECTIONS.length)
  expect(directionFrame('kinetic')).toMatchObject({ top: 'bar', nav: 'tabs', measure: 'page' })
  expect(directionFrame('clean').narrow).toBe('drawer')
  expect(directionFrame('neotokyo').narrowStatus).toBe(true)

  // On an element: the attribute, the fonts, the density (including D4 density exception) and (with a scheme) the theme; a copy carries them; `null` clears.
  const el = document.createElement('div')
  document.body.append(el)
  applyDirection(el, 'kinetic', { scheme: 'dark', color: '#7c5cf0' })
  expect(el.getAttribute('data-direction')).toBe('kinetic')
  expect(el.getAttribute('data-scheme')).toBe('dark')
  expect(el.getAttribute('data-font')).toBe('figtree')
  expect(el.style.getPropertyValue('--density-control-md')).toBe('44px')
  expect(el.style.getPropertyValue('--radius-button')).toBe('12px')
  // D4: `clean` accepts an explicit `density` override (e.g. `compact` for dense workbenches like Qamille).
  applyDirection(el, 'clean', { density: 'compact' })
  expect(el.getAttribute('data-direction')).toBe('clean')
  expect(el.style.getPropertyValue('--density-control-md')).toBe('32px')
  applyDirection(el, 'kinetic', { scheme: 'dark', color: '#7c5cf0' })
  const copy = document.createElement('div')
  copyTheme(el, copy)
  expect(copy.getAttribute('data-direction')).toBe('kinetic')
  applyDirection(el, null)
  expect(el.hasAttribute('data-direction')).toBe(false)
  expect(el.hasAttribute('data-font')).toBe(false)
  expect(el.style.getPropertyValue('--density-control-md')).toBe('36px')
  el.remove()
})
