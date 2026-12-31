// Which drawing a glyph takes for the size it is drawn at: the largest made for a size its box reaches.
import { describe, expect, test } from 'vitest'
import { classSize, fitIndex } from '../src/internal/glyph-fit'

describe('the drawing fitted to a size', () => {
  test('a box takes the largest drawing whose size it reaches, and the smallest when it is under all of them', () => {
    const sizes = [16, 20, 24, 48]
    expect([12, 14, 16, 18, 20, 22, 24, 32, 47, 48, 96].map((px) => sizes[fitIndex(sizes, px)])).toEqual([16, 16, 16, 16, 20, 20, 24, 24, 24, 48, 48])
    expect(fitIndex([20, 24], 16)).toBe(0)
    expect(fitIndex([24], 12)).toBe(0)
  })

  test('a box a fraction of a pixel short of a size is that size', () => {
    expect(fitIndex([16, 20], 19.6)).toBe(1)
    expect(fitIndex([16, 20], 19.4)).toBe(0)
  })

  test('the class gives the first guess: 16px beside text when it names no size', () => {
    expect(classSize(undefined)).toBe(16)
    expect(classSize('shrink-0 text-ink')).toBe(16)
    expect(classSize('size-4')).toBe(16)
    expect(classSize('shrink-0 size-3.5 text-ink')).toBe(14)
    expect(classSize('size-6')).toBe(24)
    // A variant of the class is not the size the glyph has at rest.
    expect(classSize('md:size-6')).toBe(16)
    expect(classSize('resize-40')).toBe(16)
  })
})
