// Verifies ProgressRing pixel-space geometry, exact round-cap arc bounds, tinted mood tracks and large dial anatomy.
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ProgressRing } from '../src/primitives'

describe('ProgressRing', () => {
  test('renders exact round-cap bounds, mood-tinted tracks, and the calibrated lg dial with caption', () => {
    const { container, rerender } = render(
      <ProgressRing size="lg" aria-label="Distance this week" value={18.4} max={30} caption="km of 30 this week">
        18.4
      </ProgressRing>,
    )

    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('viewBox')).toBe('0 0 192 192')
    const track = container.querySelector('[data-slot="progress-ring-track"]')!
    const range = container.querySelector('[data-slot="progress-ring-range"]')!
    expect(track.getAttribute('class')).toContain('stroke-accent-mark/14')
    expect(range.getAttribute('stroke-dashoffset')).toBe('-6')
    expect(range.getAttribute('stroke-linecap')).toBe('round')
    const [dash, gap] = range.getAttribute('stroke-dasharray')!.split(' ').map(Number)
    const circumference = 2 * Math.PI * 88
    expect(gap).toBeCloseTo(circumference, 3)
    expect(dash).toBeCloseTo((18.4 / 30) * circumference - 12, 3)

    // Large rings include the concentric inner dial orbit and four cardinal quarter ticks.
    const dial = container.querySelector('[data-slot="progress-ring-dial"]')!
    expect(dial.querySelectorAll('circle')).toHaveLength(1)
    expect(dial.querySelectorAll('line')).toHaveLength(4)
    expect(container.querySelector('[data-slot="progress-ring-caption"]')?.textContent).toBe('km of 30 this week')
    expect(screen.getByRole('progressbar', { name: 'Distance this week' }).getAttribute('aria-valuenow')).toBe('18.4')

    // Zero clamps to an empty butt-capped arc; tiny positive fractions clamp to a minimal visible bead.
    rerender(<ProgressRing size="md" aria-label="Upload" value={0} />)
    expect(container.querySelector('[data-slot="progress-ring-dial"]')).toBeNull()
    expect(container.querySelector('[data-slot="progress-ring-range"]')!.getAttribute('stroke-linecap')).toBe('butt')
    expect(Number(container.querySelector('[data-slot="progress-ring-range"]')!.getAttribute('stroke-dasharray')!.split(' ')[0])).toBe(0)

    rerender(<ProgressRing size="md" aria-label="Upload" value={0.5} max={100} />)
    expect(container.querySelector('[data-slot="progress-ring-range"]')!.getAttribute('stroke-linecap')).toBe('round')
    expect(Number(container.querySelector('[data-slot="progress-ring-range"]')!.getAttribute('stroke-dasharray')!.split(' ')[0])).toBeCloseTo(0.01, 4)

    // Complete closes the full circumference; error and indeterminate use their semantic track tints.
    rerender(<ProgressRing size="sm" aria-label="Upload" value={100} />)
    const smCircumference = 2 * Math.PI * 17.5
    expect(Number(container.querySelector('[data-slot="progress-ring-range"]')!.getAttribute('stroke-dasharray')!.split(' ')[0])).toBeCloseTo(smCircumference, 3)
    expect(container.querySelector('[data-slot="progress-ring-track"]')!.getAttribute('class')).toContain('stroke-success/15')

    rerender(<ProgressRing size="sm" aria-label="Upload" value={40} status="error" />)
    expect(container.querySelector('[data-slot="progress-ring-track"]')!.getAttribute('class')).toContain('stroke-destructive/15')

    rerender(<ProgressRing size="sm" aria-label="Upload" value={null} />)
    expect(container.querySelector('[data-slot="progress-ring-track"]')!.getAttribute('class')).toContain('stroke-ink/10')
  })
})
