// Unit and regression coverage for WidgetGrid spring physics, pace scaling, span mapping, deduplication,
// rowHeight bounds, RTL keyboard move/resize, gesture lifecycle teardown, multi-touch isolation, and R4 surface tracking.
import * as React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { ITALIAN_WORDS, WordsProvider } from '../src/index'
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

function Harness({
  initial = BASE_ITEMS,
  editable = true,
  rowHeight,
  headingLevel,
  dir,
  nestedCard = false,
}: {
  initial?: WidgetGridItem[]
  editable?: boolean
  rowHeight?: number
  headingLevel?: 2 | 3 | 4
  dir?: 'ltr' | 'rtl'
  nestedCard?: boolean
}) {
  const [items, setItems] = React.useState(initial)
  React.useEffect(() => {
    setItems(initial)
  }, [initial])
  return (
    <div dir={dir}>
      <WidgetGrid
        aria-label="Dashboard"
        items={items}
        rowHeight={rowHeight}
        headingLevel={headingLevel}
        onLayoutChange={editable ? setItems : undefined}
        renderItem={(item, size) => (
          <div>
            <span>{`${item.id}:${size}`}</span>
            {item.id === 'notes' ? <button type="button">Mark task</button> : null}
            {nestedCard && item.id === 'revenue' ? <Card>Nested</Card> : null}
          </div>
        )}
      />
    </div>
  )
}

describe('WidgetGrid', () => {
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

  test('handles keyboard/RTL move & resize, gesture teardown, pointercancel/multi-touch, R4 surface guard, and localization', () => {
    const outerEscape = vi.fn()
    const { rerender } = render(
      <div onKeyDown={(e) => { if (e.key === 'Escape') outerEscape() }}>
        <Harness rowHeight={-12} headingLevel={2} />
      </div>,
    )

    // Heading level prop renders h2 without skipping levels, and invalid rowHeight clamps safely.
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Revenue', 'Users', 'Notes'])

    // Keyboard resize across 2..6 columns updates span, detail level and aria-label live.
    const resize = screen.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns' })
    fireEvent.keyDown(resize, { key: 'ArrowRight' })
    expect(screen.getByRole('button', { name: 'Resize Revenue, 3 of 6 columns' })).toBeTruthy()
    expect(screen.getByText('revenue:medium')).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('button', { name: 'Resize Revenue, 3 of 6 columns' }), { key: 'ArrowUp' })
    fireEvent.keyDown(screen.getByRole('button', { name: 'Resize Revenue, 4 of 6 columns' }), { key: 'ArrowUp' })
    expect(screen.getByRole('button', { name: 'Resize Revenue, 5 of 6 columns' })).toBeTruthy()
    expect(screen.getByText('revenue:large')).toBeTruthy()

    // Keyboard lift, move right, then Escape cancels without bubbling to outer Escape handlers.
    const grip = screen.getByRole('button', { name: 'Move Revenue (large)' })
    fireEvent.keyDown(grip, { key: ' ' })
    expect(grip.getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(grip, { key: 'ArrowRight' })
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Users', 'Revenue', 'Notes'])
    fireEvent.keyDown(grip, { key: 'Escape' })
    expect(grip.getAttribute('aria-pressed')).toBe('false')
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Revenue', 'Users', 'Notes'])
    expect(outerEscape).not.toHaveBeenCalled()

    // Removing the lifted item externally clears lifted state so remaining tiles are never stuck dimmed.
    fireEvent.keyDown(grip, { key: ' ' })
    expect(grip.getAttribute('aria-pressed')).toBe('true')
    const withoutRevenue = BASE_ITEMS.slice(1)
    rerender(
      <div onKeyDown={(e) => { if (e.key === 'Escape') outerEscape() }}>
        <Harness initial={withoutRevenue} />
      </div>,
    )
    const remainingTiles = screen.getAllByRole('listitem')
    expect(remainingTiles.every((el) => !el.hasAttribute('data-dimmed'))).toBe(true)

    // Turning editable off mid-drag tears down active drag cleanly.
    const usersGrip = screen.getByRole('button', { name: 'Move Users (medium)' })
    fireEvent.keyDown(usersGrip, { key: ' ' })
    expect(usersGrip.getAttribute('aria-pressed')).toBe('true')
    rerender(<Harness initial={withoutRevenue} editable={false} />)
    expect(screen.queryByRole('button', { name: /Move|Resize/ })).toBeNull()
    expect(screen.getAllByRole('listitem').every((el) => !el.hasAttribute('data-dimmed'))).toBe(true)

    // Pointer resize ignores secondary contacts (different pointerId) and rolls back on pointercancel / Escape.
    rerender(<Harness initial={BASE_ITEMS} />)
    const gridList = screen.getByRole('list', { name: 'Dashboard' })
    Object.defineProperty(gridList, 'clientWidth', { configurable: true, value: 600 })
    const revResize = screen.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns' })
    fireEvent.pointerDown(revResize, { button: 0, pointerId: 1, isPrimary: true, clientX: 100 })
    // Mismatched pointerId must be ignored for both move and up.
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 400 })
    fireEvent.pointerUp(window, { pointerId: 2, clientX: 400 })
    expect(screen.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns' })).toBeTruthy()
    // Matching pointerId resizes live, then Escape rolls back to starting span.
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 310 })
    expect(screen.getByRole('button', { name: 'Resize Revenue, 4 of 6 columns' })).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns' })).toBeTruthy()

    // Pointer resize pointercancel also rolls back cleanly.
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns' }), {
      button: 0,
      pointerId: 3,
      isPrimary: true,
      clientX: 100,
    })
    fireEvent.pointerMove(window, { pointerId: 3, clientX: 310 })
    expect(screen.getByRole('button', { name: 'Resize Revenue, 4 of 6 columns' })).toBeTruthy()
    fireEvent.pointerCancel(window, { pointerId: 3 })
    expect(screen.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns' })).toBeTruthy()

    // Interactive descendants do not trigger long-press lift; Safari MouseEvent contextmenu during touch press is suppressed.
    vi.useFakeTimers()
    try {
      const taskBtn = screen.getByRole('button', { name: 'Mark task' })
      fireEvent.pointerDown(taskBtn, { button: 0, pointerId: 4, isPrimary: true, pointerType: 'touch', clientX: 10, clientY: 10 })
      vi.advanceTimersByTime(500)
      expect(screen.getByRole('button', { name: 'Move Notes (medium)' }).getAttribute('aria-pressed')).toBe('false')

      const firstTile = screen.getAllByRole('listitem')[0]!
      fireEvent.pointerDown(firstTile, { button: 0, pointerId: 5, isPrimary: true, pointerType: 'touch', clientX: 20, clientY: 20 })
      const ctx = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
      firstTile.dispatchEvent(ctx)
      expect(ctx.defaultPrevented).toBe(true)
      fireEvent.pointerUp(window, { pointerId: 5 })
    } finally {
      vi.useRealTimers()
    }

    // RTL direction mirrors horizontal resize and reorder arrows.
    rerender(<Harness initial={BASE_ITEMS} dir="rtl" />)
    const rtlGrid = screen.getByRole('list', { name: 'Dashboard' })
    const origGetComputedStyle = window.getComputedStyle
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
      const style = origGetComputedStyle(el, pseudo)
      if (el === rtlGrid) {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === 'direction') return 'rtl'
            const value = Reflect.get(target, prop, target)
            return typeof value === 'function' ? value.bind(target) : value
          },
        })
      }
      return style
    })
    try {
      const rtlResize = screen.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns' })
      fireEvent.keyDown(rtlResize, { key: 'ArrowLeft' })
      expect(screen.getByRole('button', { name: 'Resize Revenue, 3 of 6 columns' })).toBeTruthy()
      const rtlGrip = screen.getByRole('button', { name: 'Move Revenue (medium)' })
      fireEvent.keyDown(rtlGrip, { key: ' ' })
      fireEvent.keyDown(rtlGrip, { key: 'ArrowLeft' })
      expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Users', 'Revenue', 'Notes'])
      fireEvent.keyDown(rtlGrip, { key: ' ' })
    } finally {
      vi.restoreAllMocks()
    }

    // Italian words localize grip and resize labels cleanly.
    rerender(
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <Harness initial={BASE_ITEMS} />
      </WordsProvider>,
    )
    expect(screen.getByRole('button', { name: 'Sposta Revenue (piccolo)' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Ridimensiona Revenue, 2 di 6 colonne' })).toBeTruthy()

    // R4 runtime surface guard detects a nested Card placed inside a WidgetGrid tile.
    rerender(<Harness initial={BASE_ITEMS} nestedCard />)
    expect(surfaceConflicts().some((c) => c.kind === 'nested-card')).toBe(true)
  })
})
