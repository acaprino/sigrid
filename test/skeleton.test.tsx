// The place kept for content on its way (`Skeleton`, `Loading`): the shapes are hidden from screen readers and the
// area is a status that says once what is loading; the shapes are shown only if the wait lasts, so a load that ends at
// once never flashes them, and `immediate` shows them at once.
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { WordsProvider } from '../src'
import { Loading, Skeleton } from '../src/primitives'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const area = () => document.querySelector<HTMLElement>('[data-slot="loading"]')!

describe('Loading', () => {
  test('is a status that is busy; its shapes are not read', () => {
    render(
      <Loading immediate label="Loading the runs">
        <Skeleton />
        <Skeleton line width={80} />
      </Loading>,
    )
    const status = screen.getByRole('status')
    expect(status.getAttribute('aria-busy')).toBe('true')
    expect(status.textContent).toBe('Loading the runs')
    for (const shape of document.querySelectorAll('[data-slot="skeleton"], [data-slot="skeleton-line"]')) expect(shape.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  test('says and shows nothing until the wait has lasted, then says what is loading once', () => {
    render(
      <Loading label="Loading the runs">
        <Skeleton />
      </Loading>,
    )
    expect(area().hasAttribute('data-shown')).toBe(false)
    expect(area().textContent).toBe('')
    // The shapes are there, keeping their room, before they are shown.
    expect(document.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(1)
    act(() => void vi.advanceTimersByTime(299))
    expect(area().hasAttribute('data-shown')).toBe(false)
    act(() => void vi.advanceTimersByTime(1))
    expect(area().hasAttribute('data-shown')).toBe(true)
    expect(area().textContent).toBe('Loading the runs')
  })

  test('a load that ends before the wait never showed its shapes', () => {
    const { unmount } = render(
      <Loading>
        <Skeleton />
      </Loading>,
    )
    act(() => void vi.advanceTimersByTime(150))
    expect(area().hasAttribute('data-shown')).toBe(false)
    unmount()
    act(() => void vi.advanceTimersByTime(1000))
    expect(document.querySelector('[data-slot="loading"]')).toBeNull()
  })

  test('without a label it says the toolkit\'s word, or the app\'s', () => {
    const { unmount } = render(<Loading immediate />)
    expect(area().textContent).toBe('Loading')
    unmount()
    render(
      <WordsProvider words={{ loading: { label: 'Caricamento' } }}>
        <Loading immediate />
      </WordsProvider>,
    )
    expect(area().textContent).toBe('Caricamento')
  })
})
