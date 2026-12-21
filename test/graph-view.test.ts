import { expect, test } from 'vitest'
import { bestView, viewFor } from '../src/assemblies/GraphCanvas'

const room = { width: 1120, height: 640, top: 64, right: 24, bottom: 24, left: 24 }

test('a fit keeps the first node even when a clean canvas edge would leave it outside', () => {
  const first = { x: 0, y: 292, width: 192, height: 56 }
  const boxes = [first, { x: 232, y: 96, width: 1152, height: 392 }, { x: 1160, y: 0, width: 192, height: 56 }, { x: 1160, y: 520, width: 192, height: 56 }]
  const view = viewFor(boxes, room, 12 / 14, 1, boxes, first)
  expect(view.x).toBeGreaterThanOrEqual(0)
  expect(view.x + first.width * view.zoom).toBeLessThanOrEqual(room.width)
})

test('a fit starts at the title of a group wider than the canvas', () => {
  const frame = { x: 300, y: 60, width: 1152, height: 392 }
  const view = viewFor([frame], { ...room, width: 358 }, 12 / 14, 1, [frame], frame)
  expect(view.x + frame.x * view.zoom).toBeCloseTo(room.left)
})

test('a fit takes the room that shows every aimed thing over a larger view that leaves one out', () => {
  // Two things in a 694 × 655 canvas, the view's buttons with words under them at the top right, the small map at the
  // bottom left: the four rooms `roomsBeside` gives. Beside the map the two do not fit at the floor, so that view is
  // larger and centred on the first; above the map both fit at 1.
  const size = { width: 694, height: 655 }
  const over = [{ left: 424, top: 15, right: 680, bottom: 107 }, { left: 15, top: 490, right: 215, bottom: 640 }] as DOMRect[]
  const rooms = [
    { ...size, top: 115, right: 24, bottom: 24, left: 223 },
    { ...size, top: 115, right: 24, bottom: 173, left: 24 },
    { ...size, top: 64, right: 278, bottom: 24, left: 223 },
    { ...size, top: 64, right: 278, bottom: 173, left: 24 },
  ]
  const things = [{ x: 0, y: 0, width: 256, height: 64 }, { x: 336, y: 0, width: 256, height: 64 }]
  const ways = rooms.map((space) => viewFor(things, space, 12 / 14, 1, things, things[0]))
  expect(Math.max(...ways.map((it) => it.zoom))).toBeGreaterThan(1)
  const view = bestView(ways, things, things, over, size)
  for (const b of things) {
    const left = view.x + b.x * view.zoom
    const top = view.y + b.y * view.zoom
    expect(left).toBeGreaterThanOrEqual(0)
    expect(top).toBeGreaterThanOrEqual(0)
    expect(left + b.width * view.zoom).toBeLessThanOrEqual(size.width)
    expect(top + b.height * view.zoom).toBeLessThanOrEqual(size.height)
  }
})
