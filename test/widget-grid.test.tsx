// Pure engine & dev-only R4 surface guard tests for WidgetGrid.
// Interactive keyboard/pointer/RTL/Italian/responsive/mobile coverage lives in `test/browser/components/widget-grid.spec.ts`.
import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { surfaceConflicts } from '../src/internal/surfaces'
import {
  GridEngine,
  clampRowHeight,
  clampSpan,
  containsRect,
  createBody,
  isSettled,
  moveWidgetItem,
  narrowSpan,
  normalizeWidgets,
  resolveWidgetSpan,
  snapBody,
  stepBody,
} from '../src/internal/widget-grid-engine'
import { Card } from '../src/primitives'
import { WidgetGrid, sizeForSpan, type WidgetGridItem } from '../src/widget-grid'

const BASE_ITEMS: WidgetGridItem[] = [
  { id: 'revenue', title: 'Revenue', icon: 'trendUp', span: 2 },
  { id: 'users', title: 'Users', icon: 'contacts', span: 4 },
  { id: 'notes', title: 'Notes', icon: 'check', size: 'medium' },
]

describe('WidgetGrid engine & R4 guard', () => {
  test('spring physics scale with pace, settle smoothly, clamp rowHeight, and deduplicate items', () => {
    expect(clampSpan(0)).toBe(2)
    expect(clampSpan(9)).toBe(6)
    expect(clampRowHeight(-12)).toBe(48)
    expect(clampRowHeight(Number.NaN)).toBe(176)
    expect(clampRowHeight(200.4)).toBe(200)
    expect(sizeForSpan(2)).toBe('small')
    expect(sizeForSpan(3)).toBe('medium')
    expect(sizeForSpan(4)).toBe('medium')
    expect(sizeForSpan(5)).toBe('large')
    expect(sizeForSpan(6)).toBe('large')
    expect(sizeForSpan(6, true)).toBe('medium')
    expect(sizeForSpan(2, true)).toBe('small')
    expect(narrowSpan(2)).toBe(1)
    expect(narrowSpan(3)).toBe(2)
    expect(resolveWidgetSpan({ size: 'large' })).toBe(6)
    expect(resolveWidgetSpan({ span: 3, size: 'large' })).toBe(3)
    expect(moveWidgetItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(containsRect({ x: 10, y: 20, w: 40, h: 30 }, 30, 35)).toBe(true)
    expect(containsRect({ x: 10, y: 20, w: 40, h: 30 }, 5, 35)).toBe(false)

    // Duplicate IDs keep the first entry cleanly.
    const deduped = normalizeWidgets([
      { id: 'a', span: 2 },
      { id: 'b', span: 4 },
      { id: 'a', span: 6 },
    ])
    expect(deduped.map((entry) => `${entry.item.id}:${entry.span}`)).toEqual(['a:2', 'b:4'])

    // Pinned velocity drives bounded tilt; releasing converges to rest within 2 seconds.
    const body = createBody()
    body.pinned = true
    body.liftTarget = 1
    body.pvx = 2
    body.pvy = -2
    for (let i = 0; i < 30; i++) stepBody(body, 1 / 120)
    expect(body.lift).toBeGreaterThan(0.5)
    expect(body.ry).toBeGreaterThan(0)
    expect(body.ry).toBeLessThanOrEqual(7)
    expect(body.rx).toBeGreaterThan(0)
    expect(body.rx).toBeLessThanOrEqual(7)
    expect(isSettled(body)).toBe(false)

    body.pinned = false
    body.liftTarget = 0
    body.ox = 80
    body.sx = 0.5
    for (let i = 0; i < 240; i++) stepBody(body, 1 / 120)
    expect(isSettled(body)).toBe(true)

    // GridEngine respects pace scaling, resetBody, and snapAll.
    const fast = new GridEngine()
    const slow = new GridEngine()
    slow.pace = 2
    fast.body('x').ox = 100
    slow.body('x').ox = 100
    fast.stepAll(0.04)
    slow.stepAll(0.04)
    expect(Math.abs(fast.body('x').ox)).toBeLessThan(Math.abs(slow.body('x').ox))
    slow.body('x').pinned = true
    slow.body('x').liftTarget = 1
    slow.resetBody('x')
    expect(slow.body('x')).toMatchObject({ pinned: false, lift: 0, ox: 0 })

    fast.body('x').ox = 42
    fast.snapAll()
    expect(fast.body('x').ox).toBe(0)

    body.pinned = true
    body.ox = 42
    body.liftTarget = 1
    snapBody(body)
    expect(body.ox).toBe(42)
    expect(body.lift).toBe(1)
  })

  test('R4 runtime surface guard detects a nested Card placed inside a WidgetGrid tile', () => {
    render(
      <WidgetGrid
        aria-label="Dashboard"
        items={BASE_ITEMS}
        renderItem={(item) => (item.id === 'revenue' ? <Card>Nested</Card> : <span>{item.id}</span>)}
      />,
    )
    expect(surfaceConflicts().some((c) => c.kind === 'nested-card')).toBe(true)
  })
})
