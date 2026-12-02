// `Treemap`: a whole and the weight of its parts. What matters: the areas are the shares, every part is read whole,
// the small ones fold into «Other», a tile is a button only when the app asks, and nothing is drawn of no weight.
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { FileMap, Treemap, layoutTreemap } from '../src/chart'

const ITEMS = [
  { id: 'css', label: 'CSS', value: 10 },
  { id: 'ts', label: 'TypeScript', value: 60 },
  { id: 'py', label: 'Python', value: 30 },
  { id: 'none', label: 'Empty', value: 0 },
]

describe('layoutTreemap', () => {
  test('each tile has the area of its share, inside the box and over no other', () => {
    const values = [60, 30, 10, 5, 3, 1]
    const boxes = layoutTreemap(values, 400, 200)
    const total = values.reduce((a, b) => a + b, 0)
    boxes.forEach((box, i) => {
      expect(box.w * box.h).toBeCloseTo((values[i]! / total) * 400 * 200, 5)
      expect(box.x).toBeGreaterThanOrEqual(-1e-6)
      expect(box.y).toBeGreaterThanOrEqual(-1e-6)
      expect(box.x + box.w).toBeLessThanOrEqual(400 + 1e-6)
      expect(box.y + box.h).toBeLessThanOrEqual(200 + 1e-6)
    })
    for (let a = 0; a < boxes.length; a++) {
      for (let b = a + 1; b < boxes.length; b++) {
        const A = boxes[a]!
        const B = boxes[b]!
        const overlap = Math.max(0, Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x)) * Math.max(0, Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y))
        expect(overlap).toBeLessThan(1e-6)
      }
    }
  })

  test('nothing to lay out gives empty boxes, never a NaN', () => {
    expect(layoutTreemap([], 100, 100)).toEqual([])
    expect(layoutTreemap([0], 100, 100)).toEqual([{ x: 0, y: 0, w: 0, h: 0 }])
  })
})

describe('Treemap', () => {
  test('a list of the parts, largest first, each read whole; a part of no weight is not drawn', () => {
    render(<Treemap aria-label="Files" items={ITEMS} formatValue={(value) => `${value} files`} showLegend={false} />)
    const tiles = within(screen.getByRole('list', { name: 'Files' })).getAllByRole('listitem')
    expect(tiles.map((tile) => tile.querySelector('.sr-only')!.textContent)).toEqual(['TypeScript: 60 files, 60%', 'Python: 30 files, 30%', 'CSS: 10 files, 10%'])
  })

  test('the parts beyond maxItems are one part, «Other», which is never a button', () => {
    const onSelect = vi.fn()
    const { container } = render(<Treemap aria-label="Files" items={ITEMS} maxItems={1} onSelect={onSelect} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(1)
    expect(container.querySelector('[data-other]')!.textContent).toContain('Other: 40, 40%')
    fireEvent.click(buttons[0]!)
    expect(onSelect).toHaveBeenCalledWith('ts')
  })

  test('the chosen tile is pressed; without onSelect no tile is a button', () => {
    const { rerender } = render(<Treemap aria-label="Files" items={ITEMS} selected="py" onSelect={() => {}} />)
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false'])
    rerender(<Treemap aria-label="Files" items={ITEMS} />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  test('the legend shows every part to the eye and is not read twice; with no parts the map says so', () => {
    const { container, rerender } = render(<Treemap aria-label="Files" items={ITEMS} />)
    const legend = container.querySelector('[data-slot="treemap-legend"]')!
    expect(legend.getAttribute('aria-hidden')).toBe('true')
    expect(legend.querySelectorAll('li')).toHaveLength(3)
    rerender(<Treemap aria-label="Files" items={[]} />)
    expect(screen.getByRole('figure', { name: 'Files' }).textContent).toContain('No data to display')
  })

  test('the line under the map says the part with the focus, then the chosen one', () => {
    const { container } = render(<Treemap aria-label="Files" items={ITEMS} selected="py" onSelect={() => {}} />)
    const line = container.querySelector('[data-slot="treemap-detail"]')!
    expect(line.textContent).toBe('Python: 30, 30%')
    fireEvent.focus(screen.getAllByRole('button')[0]!)
    expect(line.textContent).toBe('TypeScript: 60, 60%')
    fireEvent.blur(screen.getAllByRole('button')[0]!)
    expect(line.textContent).toBe('Python: 30, 30%')
  })

  test('the parts of one kind share a tint and the legend lists the kinds; a group is a frame with its name', () => {
    const { container } = render(
      <Treemap
        aria-label="Files"
        items={[
          { id: 'a', label: 'a.ts', value: 50, kind: 'TypeScript', group: 'src' },
          { id: 'b', label: 'b.ts', value: 30, kind: 'TypeScript', group: 'src' },
          { id: 'c', label: 'c.py', value: 20, kind: 'Python', group: 'tools' },
        ]}
      />,
    )
    const legend = Array.from(container.querySelectorAll('[data-slot="treemap-legend"] li')).map((item) => item.textContent)
    expect(legend).toEqual(['TypeScript80 · 80%', 'Python20 · 20%'])
    const frames = Array.from(container.querySelectorAll('[data-slot="treemap-frame"]'))
    expect(frames.map((frame) => frame.textContent)).toEqual(['src', 'tools'])
    expect(frames.every((frame) => frame.getAttribute('aria-hidden') === 'true')).toBe(true)
  })
})

describe('Treemap, its movement', () => {
  test('the tiles are marked as moving when the parts change, never at the first paint nor for the same parts', () => {
    const { container, rerender } = render(<Treemap aria-label="Files" items={ITEMS} />)
    const map = () => container.querySelector('[data-slot="treemap-map"]')!
    expect(map().hasAttribute('data-moving')).toBe(false)
    rerender(<Treemap aria-label="Files" items={ITEMS} height={300} />)
    expect(map().hasAttribute('data-moving')).toBe(false)
    rerender(<Treemap aria-label="Files" items={[...ITEMS, { id: 'rs', label: 'Rust', value: 20 }]} />)
    expect(map().hasAttribute('data-moving')).toBe(true)
  })
})

describe('FileMap', () => {
  const FILES = [
    { path: 'src/lib/session.ts', size: 240 },
    { path: 'src/lib/session.ts', size: 999 },
    { path: 'src/app/main.tsx', size: 120, kind: 'TypeScript' },
    { path: 'README.md', size: 40 },
  ]

  test('a file is read by its path, grouped by its folder and chosen by its path; a path given twice is drawn once', () => {
    const onSelect = vi.fn()
    const { container } = render(<FileMap aria-label="Repository" files={FILES} formatValue={(lines) => `${lines} lines`} onSelect={onSelect} />)
    const tiles = within(screen.getByRole('list', { name: 'Repository' })).getAllByRole('button')
    expect(tiles.map((tile) => tile.querySelector('.sr-only')!.textContent)).toEqual(['src/lib/session.ts: 240 lines, 60%', 'src/app/main.tsx: 120 lines, 30%', 'README.md: 40 lines, 10%'])
    expect(Array.from(container.querySelectorAll('[data-slot="treemap-frame"]')).map((frame) => frame.textContent)).toEqual(['src/lib', 'src/app', '/'])
    fireEvent.click(tiles[0]!)
    expect(onSelect).toHaveBeenCalledWith('src/lib/session.ts')
  })

  test('without a kind a file takes its extension; with depth 0 there is no frame', () => {
    const { container } = render(<FileMap aria-label="Repository" files={FILES} depth={0} />)
    expect(Array.from(container.querySelectorAll('[data-slot="treemap-legend"] li span:nth-child(2)')).map((item) => item.textContent)).toEqual(['ts', 'TypeScript', 'md'])
    expect(container.querySelector('[data-slot="treemap-frame"]')).toBeNull()
  })
})
