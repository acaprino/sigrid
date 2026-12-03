// `CardCarousel`: a horizontal card deck browsed without discarding cards, in `fan` (default) or `stack` layout.
// Tests pure index/slot math (including 0, 1 and 2 item edge cases without duplicate keys), button, keyboard
// (including focus transfer), peeking-neighbour click and pointer drag navigation, controlled/uncontrolled modes,
// non-looping bounds, InteractionBridge events, WordsProvider overrides, and inert background cards.
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { InteractionProvider, WordsProvider, createInteractionBridge } from '../src'
import { CardCarousel, SWIPE_DISTANCE_PX, SWIPE_FLICK, carouselVisibleCards, resolveCarouselIndex } from '../src/assemblies'

type Invite = { id: string; title: string }
const INVITES: Invite[] = [
  { id: 'a', title: 'Design dinner' },
  { id: 'b', title: 'Release retro' },
  { id: 'c', title: 'Coffee walk' },
  { id: 'd', title: 'Office hours' },
]

describe('CardCarousel helpers', () => {
  test('resolveCarouselIndex wraps when loop is true and clamps when loop is false', () => {
    expect(resolveCarouselIndex(-1, 4, true)).toBe(3)
    expect(resolveCarouselIndex(4, 4, true)).toBe(0)
    expect(resolveCarouselIndex(-1, 4, false)).toBe(0)
    expect(resolveCarouselIndex(4, 4, false)).toBe(3)
    expect(resolveCarouselIndex(2, 0, true)).toBe(0)
  })

  test('carouselVisibleCards returns distinct slots without duplicating indices for small sets', () => {
    expect(carouselVisibleCards(0, 0, 'fan', true)).toEqual([])
    expect(carouselVisibleCards(0, 1, 'fan', true)).toEqual([{ index: 0, slot: 'active' }])
    expect(carouselVisibleCards(0, 1, 'stack', true)).toEqual([{ index: 0, slot: 'active' }])

    // Two items in fan mode show only one distinct neighbour (no duplicate key).
    expect(carouselVisibleCards(0, 2, 'fan', true)).toEqual([
      { index: 0, slot: 'active' },
      { index: 1, slot: 'next' },
    ])
    expect(carouselVisibleCards(1, 2, 'fan', true)).toEqual([
      { index: 0, slot: 'prev' },
      { index: 1, slot: 'active' },
    ])

    // Four items in fan mode wrap prev/next when loop is on, omit missing edge when loop is off.
    expect(carouselVisibleCards(0, 4, 'fan', true)).toEqual([
      { index: 3, slot: 'prev' },
      { index: 0, slot: 'active' },
      { index: 1, slot: 'next' },
    ])
    expect(carouselVisibleCards(0, 4, 'fan', false)).toEqual([
      { index: 0, slot: 'active' },
      { index: 1, slot: 'next' },
    ])

    // Stack mode layers up to 3 distinct cards forward.
    expect(carouselVisibleCards(3, 4, 'stack', true)).toEqual([
      { index: 3, slot: 'active' },
      { index: 0, slot: 'next' },
      { index: 1, slot: 'back' },
    ])
    expect(carouselVisibleCards(2, 4, 'stack', false)).toEqual([
      { index: 2, slot: 'active' },
      { index: 3, slot: 'next' },
    ])
    expect(carouselVisibleCards(0, 2, 'stack', true)).toEqual([
      { index: 0, slot: 'active' },
      { index: 1, slot: 'next' },
    ])
  })
})

describe('CardCarousel', () => {
  test('browses cards with fixed buttons, loops by default, updates counter and announces only after navigation', () => {
    const onIndexChange = vi.fn()
    render(
      <CardCarousel aria-label="Invites" items={INVITES} getKey={(i) => i.id} getLabel={(i) => i.title} onIndexChange={onIndexChange}>
        {(item) => <p>{item.title}</p>}
      </CardCarousel>,
    )

    expect(screen.getByRole('region', { name: 'Invites' })).toBeTruthy()
    expect(screen.getByRole('group', { name: '1 of 4: Design dinner' })).toBeTruthy()
    expect(document.querySelector('[data-slot="card-carousel-count"]')?.textContent).toBe('1 of 4')
    expect(document.querySelector('[data-slot="card-carousel-status"]')?.textContent).toBe('')

    fireEvent.click(screen.getByRole('button', { name: 'Next card' }))
    expect(onIndexChange).toHaveBeenLastCalledWith(1)
    expect(screen.getByRole('group', { name: '2 of 4: Release retro' })).toBeTruthy()
    expect(document.querySelector('[data-slot="card-carousel-status"]')?.textContent).toBe('2 of 4: Release retro')

    // Wrapping backward from index 0 lands on the last card.
    fireEvent.click(screen.getByRole('button', { name: 'Previous card' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous card' }))
    expect(onIndexChange).toHaveBeenLastCalledWith(3)
    expect(screen.getByRole('group', { name: '4 of 4: Office hours' })).toBeTruthy()
  })

  test('supports keyboard Left/Right/Home/End and transfers focus to the newly active card', () => {
    render(
      <CardCarousel aria-label="Invites" items={INVITES} getKey={(i) => i.id} getLabel={(i) => i.title}>
        {(item) => <p>{item.title}</p>}
      </CardCarousel>,
    )
    const active = () => document.querySelector<HTMLElement>('[data-slot="card-carousel-card"][data-position="active"]')!
    active().focus()
    expect(document.activeElement).toBe(active())

    fireEvent.keyDown(active(), { key: 'ArrowRight' })
    expect(active().getAttribute('aria-label')).toBe('2 of 4: Release retro')
    expect(document.activeElement).toBe(active())

    fireEvent.keyDown(active(), { key: 'End' })
    expect(active().getAttribute('aria-label')).toBe('4 of 4: Office hours')
    expect(document.activeElement).toBe(active())

    fireEvent.keyDown(active(), { key: 'Home' })
    expect(active().getAttribute('aria-label')).toBe('1 of 4: Design dinner')
    expect(document.activeElement).toBe(active())

    fireEvent.keyDown(active(), { key: 'ArrowLeft' })
    expect(active().getAttribute('aria-label')).toBe('4 of 4: Office hours')
    expect(document.activeElement).toBe(active())
  })

  test('navigates by clicking a peeking neighbour card and keeps background interiors inert', () => {
    render(
      <CardCarousel aria-label="Invites" items={INVITES} getKey={(i) => i.id} getLabel={(i) => i.title}>
        {(item) => (
          <>
            <p>{item.title}</p>
            <button type="button">Open {item.title}</button>
          </>
        )}
      </CardCarousel>,
    )
    const nextCard = document.querySelector<HTMLElement>('[data-slot="card-carousel-card"][data-position="next"]')!
    expect(nextCard.getAttribute('aria-hidden')).toBe('true')
    expect(nextCard.querySelector('[inert]')).toBeTruthy()

    fireEvent.click(nextCard)
    expect(screen.getByRole('group', { name: '2 of 4: Release retro' })).toBeTruthy()
  })

  test('navigates on horizontal drag past threshold, ignores short drags, and emits detent/commit events', () => {
    const bridge = createInteractionBridge()
    const kinds: string[] = []
    bridge.subscribe((event) => kinds.push(event.kind))

    render(
      <InteractionProvider bridge={bridge}>
        <CardCarousel aria-label="Photos" items={INVITES} layout="stack" getKey={(i) => i.id} getLabel={(i) => i.title}>
          {(item) => <p>{item.title}</p>}
        </CardCarousel>
      </InteractionProvider>,
    )
    const active = () => document.querySelector<HTMLElement>('[data-slot="card-carousel-card"][data-position="active"]')!

    // Short drag stays on card 1.
    fireEvent.pointerDown(active(), { pointerId: 1, isPrimary: true, button: 0, clientX: 200, clientY: 100 })
    fireEvent.pointerMove(active(), { pointerId: 1, clientX: 200 - (SWIPE_FLICK.distance - 2), clientY: 100 })
    fireEvent.pointerUp(active(), { pointerId: 1, clientX: 200 - (SWIPE_FLICK.distance - 2), clientY: 100 })
    expect(active().getAttribute('aria-label')).toBe('1 of 4: Design dinner')

    // Dragging left past SWIPE_DISTANCE_PX advances to card 2.
    fireEvent.pointerDown(active(), { pointerId: 2, isPrimary: true, button: 0, clientX: 200, clientY: 100 })
    fireEvent.pointerMove(active(), { pointerId: 2, clientX: 200 - SWIPE_DISTANCE_PX - 10, clientY: 100 })
    fireEvent.pointerUp(active(), { pointerId: 2, clientX: 200 - SWIPE_DISTANCE_PX - 10, clientY: 100 })
    expect(active().getAttribute('aria-label')).toBe('2 of 4: Release retro')
    expect(kinds).toContain('detent')
    expect(kinds).toContain('commit')
  })

  test('respects controlled index, non-looping bounds, WordsProvider overrides, and empty state', () => {
    function Controlled() {
      const [index, setIndex] = useState(0)
      return (
        <WordsProvider words={{ carousel: { previous: 'Precedente', next: 'Successiva', count: (p, t) => `${p}/${t}`, empty: 'Vuoto' } }}>
          <CardCarousel aria-label="Inviti" items={INVITES} index={index} onIndexChange={setIndex} loop={false} getKey={(i) => i.id} getLabel={(i) => i.title}>
            {(item) => <p>{item.title}</p>}
          </CardCarousel>
        </WordsProvider>
      )
    }
    const { rerender } = render(<Controlled />)
    const prevBtn = screen.getByRole<HTMLButtonElement>('button', { name: 'Precedente' })
    const nextBtn = screen.getByRole<HTMLButtonElement>('button', { name: 'Successiva' })
    expect(prevBtn.disabled).toBe(true)
    expect(nextBtn.disabled).toBe(false)
    expect(document.querySelector('[data-slot="card-carousel-count"]')?.textContent).toBe('1/4')

    fireEvent.click(nextBtn)
    expect(prevBtn.disabled).toBe(false)
    expect(document.querySelector('[data-slot="card-carousel-count"]')?.textContent).toBe('2/4')

    // Empty state keeps disabled buttons in place (R14) and renders fallback text.
    rerender(
      <WordsProvider words={{ carousel: { empty: 'Nessuna scheda' } }}>
        <CardCarousel aria-label="Vuoto" items={[]} getKey={(i: Invite) => i.id} getLabel={(i: Invite) => i.title}>
          {(item) => <p>{item.title}</p>}
        </CardCarousel>
      </WordsProvider>,
    )
    expect(screen.getByText('Nessuna scheda')).toBeTruthy()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Previous card' }).disabled).toBe(true)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next card' }).disabled).toBe(true)
  })
})
