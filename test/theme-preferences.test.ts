// @vitest-environment node
// Theme preferences can come from older local storage entries or a partially invalid import.
import { expect, test } from 'vitest'
import { ownTheme, themeTone } from '../src/theme-engine'

test('a saved accent from the old string format becomes a normalized theme', () => {
  expect(ownTheme('#ABCDEF')).toEqual({ accent: '#abcdef' })
  expect(ownTheme({ background: 'match' })).toBeNull()
})

test('invalid saved fields fall back independently while valid choices survive', () => {
  expect(ownTheme({ accent: '#123456', background: 'plaid', second: 7, sidebar: 'dark', tint: 'medium' }))
    .toEqual({ accent: '#123456', sidebar: 'dark' })
  expect(themeTone({ intensity: 'neon', light: 'darker' })).toEqual({ light: 'darker' })
  expect(themeTone({ intensity: 'neon', light: 3 })).toBeNull()
})
