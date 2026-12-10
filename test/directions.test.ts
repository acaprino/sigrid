import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { DIRECTIONS, DIRECTION_IDS, TOUCH_TARGET, applyDirection, copyTheme, directionById, directionTheme, tokensFor } from '../src'
import { root } from './helpers'

const css = readFileSync(`${root}src/styles/theme.css`, 'utf8')

test('a direction is one preset over one base: imago is the toolkit as it is, the others restate only its physics', () => {
  // `imago` is the catalogue's own ladder and deep neutral dark, and no rule of the stylesheet names it.
  const imago = directionTheme({ direction: 'imago', color: '#00857a' })
  const light = tokensFor(imago, 'light').colors as Record<string, string>
  const dark = tokensFor(imago, 'dark').colors as Record<string, string>
  expect([light['paper'], light['paper-2'], dark['paper'], dark['popover']]).toEqual(['#f4f4f4', '#e9e9e9', '#101010', '#222222'])
  expect(tokensFor(imago, 'light').shape['--radius-lg']).toBe('10px')
  expect(directionById('imago').density.control.md).toBe(36)
  expect(css).not.toContain('[data-direction="imago"]')

  // `clean` stands on white and on zinc's near-black, with the divider it draws its hairlines in.
  const clean = directionTheme({ direction: 'clean', color: '#2563eb' })
  const cleanLight = tokensFor(clean, 'light').colors as Record<string, string>
  const cleanDark = tokensFor(clean, 'dark').colors as Record<string, string>
  expect([cleanLight['paper'], cleanLight['line'], cleanDark['paper'], cleanDark['line']]).toEqual(['#ffffff', '#e4e4e7', '#09090b', '#27272a'])
  expect(directionById('clean').density.control.md).toBe(40)

  for (const def of DIRECTIONS) {
    // An unknown or missing colour is the direction's own seed, and every direction with physics has its block.
    expect(directionTheme({ direction: def.id, color: 'teal' })).toEqual(directionTheme({ direction: def.id }))
    if (def.id !== 'imago') expect(css).toContain(`[data-direction="${def.id}"],`)
    // No direction asks for a row under a finger's reach once the pointer is coarse: the floor is the stylesheet's.
    expect(def.density.row.height).toBeLessThanOrEqual(72)
    expect(TOUCH_TARGET).toBe(44)
  }
  expect(DIRECTIONS.map((d) => d.id)).toEqual([...DIRECTION_IDS])

  // On an element: the attribute, the fonts, the density and (with a scheme) the theme; a copy carries them; `null` clears.
  const el = document.createElement('div')
  document.body.append(el)
  applyDirection(el, 'phazly', { scheme: 'dark', color: '#7c5cf0' })
  expect(el.getAttribute('data-direction')).toBe('phazly')
  expect(el.getAttribute('data-scheme')).toBe('dark')
  expect(el.getAttribute('data-font')).toBe('figtree')
  expect(el.style.getPropertyValue('--density-control-md')).toBe('44px')
  expect(el.style.getPropertyValue('--radius-button')).toBe('12px')
  const copy = document.createElement('div')
  copyTheme(el, copy)
  expect(copy.getAttribute('data-direction')).toBe('phazly')
  applyDirection(el, null)
  expect(el.hasAttribute('data-direction')).toBe(false)
  expect(el.hasAttribute('data-font')).toBe(false)
  expect(el.style.getPropertyValue('--density-control-md')).toBe('36px')
  el.remove()
})
