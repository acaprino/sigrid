// @vitest-environment node
// Viewport geometry in an embedded phone is half of its CSS size. Both masks must start
// on the real trigger and finish beyond every corner, even with an offset portal.
import { expect, test } from 'vitest'
import { menuRevealFrames } from '../src/internal/menu-reveal'

const phone = { left: 120, top: 70, width: 195, height: 422 }
const button = { left: 180, top: 450, width: 60, height: 22 }

test('a scaled pill maps its corners and radius into panel coordinates', () => {
  const [start, end] = menuRevealFrames('pill-expand', phone, button, false, 390, 844)
  expect(start).toBe('inset(760px 150px 40px 120px round 22px)')
  // Both ends stay rounded and the last arc clears the panel's corners.
  const bounds = end?.match(/^inset\(-([\d.]+)px round ([\d.]+)px\)$/)
  expect(Number(bounds?.[2])).toBeGreaterThan(0)
  expect(Number(bounds?.[1])).toBeGreaterThanOrEqual(Number(bounds?.[2]))
})

test('the circle starts at the button centre and reaches the opposite corner', () => {
  const [start, end] = menuRevealFrames('circle-reveal', phone, button, true, 390, 844)
  expect(start).toBe('circle(0px at 180px 782px)')
  const radius = Number(end?.match(/^circle\(([\d.]+)px/)?.[1])
  for (const x of [0, 390]) {
    for (const y of [0, 844]) expect(Math.hypot(x - 180, y - 782)).toBeLessThanOrEqual(radius)
  }
})
