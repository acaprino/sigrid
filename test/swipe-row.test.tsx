// `SwipeRow`: the swipe of an `ItemRow` around a row of the app's own. Past the mark, letting go does the action of
// that side; before it nothing is done; a side with no action does nothing; `touchOnly` leaves the mouse alone.
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { SwipeRow } from '../src/components'

const shell = () => document.querySelector<HTMLElement>('[data-slot="item-row-swipe"]')!
const rail = () => document.querySelector<HTMLElement>('[data-slot="item-row-swipe-rail"]')
const drag = (from: number, to: number, pointerType = 'touch') => {
  fireEvent.pointerDown(shell(), { pointerId: 1, pointerType, button: 0, clientX: from, clientY: 10 })
  fireEvent.pointerMove(shell(), { pointerId: 1, pointerType, clientX: (from + to) / 2, clientY: 10 })
  fireEvent.pointerMove(shell(), { pointerId: 1, pointerType, clientX: to, clientY: 10 })
}
const lift = (at: number, pointerType = 'touch') => fireEvent.pointerUp(shell(), { pointerId: 1, pointerType, clientX: at, clientY: 10 })

test('past the mark the strip is armed and letting go does that side\'s action; before it nothing is done', () => {
  const done = vi.fn()
  const postpone = vi.fn()
  render(
    <SwipeRow start={{ label: 'Done', icon: 'check', tone: 'accent', onAction: done }} end={{ label: 'Postpone', icon: 'clock', onAction: postpone }}>
      <p>Pay the rent</p>
    </SwipeRow>,
  )
  expect(screen.getByText('Pay the rent')).toBeTruthy()
  drag(100, 140)
  expect(rail()!.textContent).toBe('Done')
  expect(rail()!.hasAttribute('data-armed')).toBe(false)
  lift(140)
  expect(done).not.toHaveBeenCalled()
  expect(rail()).toBeNull()

  drag(100, 220)
  expect(rail()!.getAttribute('data-side')).toBe('start')
  expect(rail()!.hasAttribute('data-armed')).toBe(true)
  lift(220)
  expect(done).toHaveBeenCalledTimes(1)
  expect(postpone).not.toHaveBeenCalled()

  drag(300, 180)
  expect(rail()!.textContent).toBe('Postpone')
  expect(rail()!.getAttribute('data-side')).toBe('end')
  lift(180)
  expect(postpone).toHaveBeenCalledTimes(1)
  expect(done).toHaveBeenCalledTimes(1)
})

test('a side with no action shows no strip and does nothing', () => {
  const postpone = vi.fn()
  render(
    <SwipeRow end={{ label: 'Postpone', icon: 'clock', onAction: postpone }}>
      <p>Pay the rent</p>
    </SwipeRow>,
  )
  drag(100, 260)
  expect(rail()).toBeNull()
  lift(260)
  expect(postpone).not.toHaveBeenCalled()
})

test('a cancelled gesture does nothing, even past the mark', () => {
  const done = vi.fn()
  render(
    <SwipeRow start={{ label: 'Done', icon: 'check', onAction: done }}>
      <p>Pay the rent</p>
    </SwipeRow>,
  )
  drag(100, 260)
  fireEvent.pointerCancel(shell(), { pointerId: 1, pointerType: 'touch', clientX: 260, clientY: 10 })
  expect(done).not.toHaveBeenCalled()
  expect(rail()).toBeNull()
})

test('with touchOnly a mouse does not swipe, a finger does', () => {
  const done = vi.fn()
  render(
    <SwipeRow touchOnly start={{ label: 'Done', icon: 'check', onAction: done }}>
      <p>Pay the rent</p>
    </SwipeRow>,
  )
  drag(100, 260, 'mouse')
  expect(rail()).toBeNull()
  lift(260, 'mouse')
  expect(done).not.toHaveBeenCalled()
  drag(100, 260)
  lift(260)
  expect(done).toHaveBeenCalledTimes(1)
})

test('with neither action, or disabled, the row is drawn and nothing swipes', () => {
  const { unmount } = render(
    <SwipeRow>
      <p>Pay the rent</p>
    </SwipeRow>,
  )
  expect(screen.getByText('Pay the rent')).toBeTruthy()
  expect(document.querySelector('[data-slot="item-row-swipe"]')).toBeNull()
  unmount()
  const done = vi.fn()
  render(
    <SwipeRow disabled start={{ label: 'Done', icon: 'check', onAction: done }}>
      <p>Pay the rent</p>
    </SwipeRow>,
  )
  drag(100, 260)
  lift(260)
  expect(done).not.toHaveBeenCalled()
})
