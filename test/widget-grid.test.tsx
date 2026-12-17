// Pure geometry, registry springs & dev-only R4 surface guard tests for WidgetGrid.
// Interactive keyboard/pointer/RTL/Italian/responsive/mobile coverage lives in `test/browser/components/widget-grid.spec.ts`.
import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { DEFAULT_MOTION_SETTINGS, MOTION_PHYSICS, resolveMotionSpring, type MotionSettings } from '../src/internal/motion-registry'
import { surfaceConflicts } from '../src/internal/surfaces'
import {
  clampRowHeight,
  clampSpan,
  containsRect,
  moveWidgetItem,
  narrowSpan,
  normalizeWidgets,
  resolveWidgetSpan,
} from '../src/internal/widget-grid-engine'
import { Card } from '../src/primitives'
import { WidgetGrid, sizeForSpan, type WidgetGridItem } from '../src/widget-grid'

const BASE_ITEMS: WidgetGridItem[] = [
  { id: 'revenue', title: 'Revenue', icon: 'trendUp', span: 2 },
  { id: 'users', title: 'Users', icon: 'contacts', span: 4 },
  { id: 'notes', title: 'Notes', icon: 'check', size: 'medium' },
]

/** Overshoot and time of the first peak (s) of a unit step on a spring with mass. */
function analytic({ stiffness, damping, mass }: { stiffness: number; damping: number; mass: number }) {
  const omega = Math.sqrt(stiffness / mass)
  const zeta = damping / (2 * Math.sqrt(stiffness * mass))
  const damped = omega * Math.sqrt(1 - zeta ** 2)
  return { overshoot: Math.exp((-zeta * omega * Math.PI) / damped), peak: Math.PI / damped }
}

/** The same for Kokonut UI's Widget Grid integrator, the feel the cells keep: semi-implicit Euler at 120 Hz. */
function kokonut(k: number, zeta: number) {
  const c = 2 * Math.sqrt(k) * zeta
  let x = -1
  let v = 0
  let best = { overshoot: 0, peak: 0 }
  for (let i = 1; i <= 240; i++) {
    v += (-k * x - c * v) / 120
    x += v / 120
    if (x > best.overshoot) best = { overshoot: x, peak: i / 120 }
  }
  return best
}

describe('WidgetGrid geometry, springs & R4 guard', () => {
  test('the Rich springs keep the feel of the former 120 Hz engine (move, lift and tilt)', () => {
    for (const [profile, k, zeta] of [['grid', 420, 0.76], ['lift', 520, 0.82], ['tilt', 260, 0.6]] as const) {
      const now = analytic(MOTION_PHYSICS[profile])
      const before = kokonut(k, zeta)
      expect(Math.abs(now.overshoot - before.overshoot), profile).toBeLessThan(0.003)
      expect(Math.abs(now.peak - before.peak), profile).toBeLessThan(1 / 60)
    }
  })

  test('the cell springs follow Rich, Calm, Minimal, the reorder switch, its speed, the pace and the bounce switch', () => {
    const spring = (options: Partial<MotionSettings>, pace = 1, profile: 'grid' | 'lift' | 'tilt' = 'grid') =>
      resolveMotionSpring('reorder', profile, { ...DEFAULT_MOTION_SETTINGS, ...options }, pace)
    for (const profile of ['grid', 'lift', 'tilt'] as const) {
      expect(spring({}, 1, profile)).toEqual({ type: 'spring', ...MOTION_PHYSICS[profile] })
    }
    // A slower pace or speed keeps the damping ratio and stretches the time: k / s², c / s.
    const { stiffness, damping, mass } = MOTION_PHYSICS.grid
    expect(spring({}, 2)).toEqual({ type: 'spring', stiffness: stiffness / 4, damping: damping / 2, mass })
    expect(spring({ speed: { reorder: 2 } })).toEqual(spring({}, 2))
    // Calm, or Rich with the bounce switched off: a critically damped spring in the preset's time.
    expect(spring({ preset: 'calm' })).toMatchObject({ type: 'spring', bounce: 0 })
    expect(spring({ effects: { bounce: false } })).toMatchObject({ type: 'spring', bounce: 0 })
    // Minimal and the reorder switch turned off: the cells are where they belong at once.
    expect(spring({ preset: 'quiet' })).toEqual({ duration: 0 })
    expect(spring({ off: ['reorder'] })).toEqual({ duration: 0 })
  })

  test('geometry clamps rowHeight and spans, maps sizes, and deduplicates items', () => {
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
