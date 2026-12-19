// `edgeScrollSpeed`: how fast a held card scrolls a box, from where the pointer is in it.
import { expect, test } from 'vitest'
import { edgeScrollSpeed } from '../src/internal/edge-scroll'

test('the middle of the box never scrolls, the 48px at each end do, towards that end', () => {
  expect(edgeScrollSpeed(300, 100, 700)).toBe(0)
  expect(edgeScrollSpeed(148, 100, 700)).toBe(0)
  expect(edgeScrollSpeed(652, 100, 700)).toBe(0)
  expect(edgeScrollSpeed(147, 100, 700)).toBeLessThan(0)
  expect(edgeScrollSpeed(653, 100, 700)).toBeGreaterThan(0)
})

test('nearer the edge is faster, and past the edge is no faster than at it', () => {
  const slow = edgeScrollSpeed(660, 100, 700)
  const fast = edgeScrollSpeed(690, 100, 700)
  expect(fast).toBeGreaterThan(slow)
  expect(edgeScrollSpeed(700, 100, 700)).toBeCloseTo(0.96)
  expect(edgeScrollSpeed(900, 100, 700)).toBeCloseTo(0.96)
  expect(edgeScrollSpeed(100, 100, 700)).toBeCloseTo(-0.96)
  expect(edgeScrollSpeed(-50, 100, 700)).toBeCloseTo(-0.96)
})

test('a short box keeps a still middle: its edges are a quarter of it', () => {
  expect(edgeScrollSpeed(50, 0, 100)).toBe(0)
  expect(edgeScrollSpeed(30, 0, 100)).toBe(0)
  expect(edgeScrollSpeed(20, 0, 100)).toBeLessThan(0)
  expect(edgeScrollSpeed(80, 0, 100)).toBeGreaterThan(0)
  expect(edgeScrollSpeed(10, 0, 0)).toBe(0)
})
