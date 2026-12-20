import { expect, test } from 'vitest'
import { viewFor } from '../src/assemblies/GraphCanvas'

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
