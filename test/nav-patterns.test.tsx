// An interrupted or unrelated pointer must not trigger Back in NavPages.
import { fireEvent, render } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { NavPages, type NavPage } from '../src/layout'

const PAGES: readonly NavPage[] = [
  { id: 'settings', title: 'Settings' },
  { id: 'notifications', title: 'Notifications' },
  { id: 'email', title: 'Email' },
]

describe('NavPages', () => {
  test('another pointer cannot release an edge drag, and lost capture restores the page', () => {
    const back = vi.fn()
    const { container, getByRole } = render(<NavPages pages={PAGES} onBack={back}><input aria-label="Search" /></NavPages>)
    const section = container.querySelector('[data-slot="nav-pages"]')!
    const surface = container.querySelector<HTMLElement>('[data-slot="nav-pages-surface"]')!
    const first = { pointerId: 1, pointerType: 'touch', isPrimary: true }
    fireEvent.pointerDown(getByRole('textbox'), { ...first, clientX: 5 })
    fireEvent.pointerMove(section, { ...first, clientX: 95 })
    expect(surface.hasAttribute('data-swiping')).toBe(false)
    fireEvent.pointerDown(section, { ...first, clientX: 5 })
    fireEvent.pointerMove(section, { ...first, clientX: 45 })
    fireEvent.pointerUp(section, { pointerId: 2, pointerType: 'touch', clientX: 110 })
    expect(surface.hasAttribute('data-swiping')).toBe(true)
    fireEvent.lostPointerCapture(section, first)
    expect(surface.hasAttribute('data-swiping')).toBe(false)
    expect(back).not.toHaveBeenCalled()
  })
})
