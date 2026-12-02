// The three parts of navigation added for the seven patterns (docs/patterns.md, «Seven ways to move around»): what
// each does with a press and a key. How they look and move is checked in a browser.
import { fireEvent, render } from '@testing-library/react'
import * as React from 'react'
import { describe, expect, test, vi } from 'vitest'
import { HubGrid } from '../src/components'
import { NavPages, type NavPage } from '../src/layout'
import { SwipePager } from '../src/assemblies'

const PAGES: readonly NavPage[] = [
  { id: 'settings', title: 'Settings' },
  { id: 'notifications', title: 'Notifications' },
  { id: 'email', title: 'Email' },
]

describe('NavPages', () => {
  test('the first page has a title and no way back', () => {
    const { getByRole, queryByRole } = render(<NavPages pages={PAGES.slice(0, 1)} onBack={() => {}}>rows</NavPages>)
    expect(getByRole('heading', { level: 1 }).textContent).toBe('Settings')
    expect(queryByRole('button')).toBeNull()
    expect(queryByRole('navigation')).toBeNull()
  })

  test('the way back is named by the page it leads to, and asks for that page', () => {
    const onBack = vi.fn()
    const { getByRole } = render(<NavPages pages={PAGES} onBack={onBack}>rows</NavPages>)
    expect(getByRole('heading', { level: 1 }).textContent).toBe('Email')
    fireEvent.click(getByRole('button', { name: 'Back to Notifications' }))
    expect(onBack).toHaveBeenLastCalledWith(PAGES[1])
  })

  test('the trail names the pages above, and each is a way back to its level', () => {
    const onBack = vi.fn()
    const { getByRole } = render(<NavPages pages={PAGES} onBack={onBack}>rows</NavPages>)
    const trail = getByRole('navigation', { name: 'You are in' })
    expect(Array.from(trail.querySelectorAll('button')).map((b) => b.textContent)).toEqual(['Settings', 'Notifications'])
    fireEvent.click(getByRole('button', { name: 'Settings' }))
    expect(onBack).toHaveBeenLastCalledWith(PAGES[0])
  })

  test('Alt and the arrow to the start go back; the arrow alone does not', () => {
    const onBack = vi.fn()
    const { getByRole } = render(<NavPages pages={PAGES} onBack={onBack}>rows</NavPages>)
    const title = getByRole('heading', { level: 1 })
    fireEvent.keyDown(title, { key: 'ArrowLeft' })
    expect(onBack).not.toHaveBeenCalled()
    fireEvent.keyDown(title, { key: 'ArrowLeft', altKey: true })
    expect(onBack).toHaveBeenLastCalledWith(PAGES[1])
  })

  test('when the page changes the focus goes to its title, and not on the first page shown', () => {
    const { getByRole, rerender } = render(<NavPages pages={PAGES.slice(0, 1)} onBack={() => {}}>rows</NavPages>)
    expect(document.activeElement).toBe(document.body)
    rerender(<NavPages pages={PAGES.slice(0, 2)} onBack={() => {}}>rows</NavPages>)
    expect(document.activeElement).toBe(getByRole('heading', { level: 1 }))
    expect(getByRole('heading', { level: 1 }).textContent).toBe('Notifications')
  })
})

describe('HubGrid', () => {
  const items = [
    { id: 'pay', label: 'Pay', icon: <svg /> },
    { id: 'scan', label: 'Scan', icon: <svg /> },
    { id: 'loans', label: 'Loans', icon: <svg />, disabled: true },
  ]

  test('it is a navigation of named buttons, and a press names the place', () => {
    const onSelect = vi.fn()
    const { getByRole, getAllByRole } = render(<HubGrid aria-label="Services" items={items} onSelect={onSelect} />)
    expect(getByRole('navigation', { name: 'Services' })).toBeTruthy()
    expect(getAllByRole('button').map((b) => b.textContent)).toEqual(['Pay', 'Scan', 'Loans'])
    fireEvent.click(getByRole('button', { name: 'Scan' }))
    expect(onSelect).toHaveBeenLastCalledWith('scan')
  })

  test('a place that cannot be reached takes no press', () => {
    const onSelect = vi.fn()
    const { getByRole } = render(<HubGrid aria-label="Services" items={items} onSelect={onSelect} />)
    expect((getByRole('button', { name: 'Loans' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(getByRole('button', { name: 'Loans' }))
    expect(onSelect).not.toHaveBeenCalled()
  })
})

describe('SwipePager', () => {
  const items = ['a', 'b', 'c']
  const pager = (props: Partial<React.ComponentProps<typeof SwipePager<string>>> = {}) => (
    <SwipePager aria-label="Clips" items={items} getKey={(item) => item} renderPage={(item, { current }) => <p>{`${item}${current ? ' open' : ''}`}</p>} {...props} />
  )
  const open = (container: HTMLElement) => container.querySelector('[data-current]')?.textContent

  test('every page is named by its place, and the first is open', () => {
    const { getAllByRole, container } = render(pager())
    expect(getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(['Page 1 of 3', 'Page 2 of 3', 'Page 3 of 3'])
    expect(open(container)).toBe('a open')
  })

  test('the two buttons turn the pages and stop at the ends', () => {
    const onIndexChange = vi.fn()
    const { getByRole, container } = render(pager({ onIndexChange }))
    const previous = getByRole('button', { name: 'Previous page' }) as HTMLButtonElement
    const next = getByRole('button', { name: 'Next page' }) as HTMLButtonElement
    expect(previous.disabled).toBe(true)
    fireEvent.click(next)
    expect(onIndexChange).toHaveBeenLastCalledWith(1)
    expect(open(container)).toBe('b open')
    fireEvent.click(next)
    expect(open(container)).toBe('c open')
    expect(next.disabled).toBe(true)
    fireEvent.click(previous)
    expect(open(container)).toBe('b open')
  })

  test('the arrows, Home and End turn the pages when the pages are in focus', () => {
    const { container } = render(pager())
    const pages = container.querySelector('[data-slot="swipe-pager-pages"]') as HTMLElement
    fireEvent.keyDown(pages, { key: 'ArrowDown' })
    expect(open(container)).toBe('b open')
    fireEvent.keyDown(pages, { key: 'End' })
    expect(open(container)).toBe('c open')
    fireEvent.keyDown(pages, { key: 'ArrowDown' })
    expect(open(container)).toBe('c open')
    fireEvent.keyDown(pages, { key: 'Home' })
    expect(open(container)).toBe('a open')
    fireEvent.keyDown(pages, { key: 'PageUp' })
    expect(open(container)).toBe('a open')
  })

  test('when the app holds the page, it is the app that changes it', () => {
    const onIndexChange = vi.fn()
    const { getByRole, container, rerender } = render(pager({ index: 1, onIndexChange }))
    expect(open(container)).toBe('b open')
    fireEvent.click(getByRole('button', { name: 'Next page' }))
    expect(onIndexChange).toHaveBeenLastCalledWith(2)
    expect(open(container)).toBe('b open')
    rerender(pager({ index: 2, onIndexChange }))
    expect(open(container)).toBe('c open')
  })
})
