// `useSwipePages`: a sideways swipe moves between the pages of a flow and the page follows the finger; a short swipe, a
// swipe that is mostly up and down, and one that starts in a field or on a strip that scrolls sideways change nothing.
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { useSwipePages } from '../src'

const IDS = ['capture', 'decide', 'do'] as const

function Pages({ value, onValueChange, disabled }: { value: string; onValueChange: (id: (typeof IDS)[number]) => void; disabled?: boolean }) {
  const { page, area } = useSwipePages({ ids: IDS, value, onValueChange, disabled })
  return (
    <main {...area}>
      <div ref={page} data-testid="page">
        <p>card</p>
        <textarea aria-label="Thought" />
        <div data-scroll-x="">chips</div>
      </div>
    </main>
  )
}

const swipe = (el: Element, from: [number, number], to: [number, number]) => {
  fireEvent.touchStart(el, { touches: [{ clientX: from[0], clientY: from[1] }] })
  fireEvent.touchMove(el, { touches: [{ clientX: to[0], clientY: to[1] }] })
}
const lift = (el: Element, at: [number, number]) => fireEvent.touchEnd(el, { changedTouches: [{ clientX: at[0], clientY: at[1] }] })

test('a swipe to the start opens the next page, one to the end the page before, and the page follows the finger', () => {
  const pick = vi.fn()
  render(<Pages value="decide" onValueChange={pick} />)
  const main = screen.getByRole('main')
  const page = screen.getByTestId('page')
  expect(main.style.touchAction).toBe('pan-y')
  swipe(main, [220, 100], [100, 104])
  expect(page.style.transform).toBe('translate3d(-120px,0,0)')
  lift(main, [100, 104])
  expect(pick).toHaveBeenCalledWith('do')
  pick.mockClear()
  swipe(main, [100, 100], [240, 96])
  lift(main, [240, 96])
  expect(pick).toHaveBeenCalledWith('capture')
})

test('a short swipe comes back, and one that is mostly up and down is the page\'s scroll', () => {
  const pick = vi.fn()
  render(<Pages value="decide" onValueChange={pick} />)
  const main = screen.getByRole('main')
  const page = screen.getByTestId('page')
  swipe(main, [220, 100], [200, 101])
  lift(main, [200, 101])
  expect(page.style.transform).toBe('')
  swipe(main, [220, 100], [180, 300])
  expect(page.style.transform).toBe('')
  lift(main, [60, 320])
  expect(pick).not.toHaveBeenCalled()
})

test('the first page has nothing before it: the page only gives a little and stays', () => {
  const pick = vi.fn()
  render(<Pages value="capture" onValueChange={pick} />)
  const main = screen.getByRole('main')
  swipe(main, [100, 100], [300, 100])
  expect(screen.getByTestId('page').style.transform).toBe('translate3d(50px,0,0)')
  lift(main, [300, 100])
  expect(pick).not.toHaveBeenCalled()
})

test('a finger that starts in a field or on a strip that scrolls sideways keeps its gesture', () => {
  const pick = vi.fn()
  render(<Pages value="decide" onValueChange={pick} />)
  for (const el of [screen.getByRole('textbox', { name: 'Thought' }), screen.getByText('chips')]) {
    swipe(el, [220, 100], [60, 100])
    lift(el, [60, 100])
  }
  expect(pick).not.toHaveBeenCalled()
})

test('a page outside the flow, or disabled: no handler and nothing swipes', () => {
  const pick = vi.fn()
  const { rerender } = render(<Pages value="settings" onValueChange={pick} />)
  const main = screen.getByRole('main')
  expect(main.style.touchAction).toBe('')
  swipe(main, [220, 100], [60, 100])
  lift(main, [60, 100])
  rerender(<Pages value="decide" onValueChange={pick} disabled />)
  swipe(main, [220, 100], [60, 100])
  lift(main, [60, 100])
  expect(pick).not.toHaveBeenCalled()
})
