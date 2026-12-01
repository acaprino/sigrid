// `FocusCard` and `ChipStrip`: single-item focus card with round actions and horizontal toggleable chips.
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { ChipStrip, Empty, FocusCard } from '../src/components'

test('FocusCard renders eyebrow, badge, clickable title and round actions', () => {
  const onOpen = vi.fn()
  const onDone = vi.fn()
  const onFocus = vi.fn()
  render(
    <FocusCard
      aria-label="Now"
      tone="accent"
      eyebrow="3 · Do · 1 of 4"
      badge="24:10"
      title="Call the dentist"
      onTitleClick={onOpen}
      titleLabel="Open Call the dentist"
      subtitle="Home · 11:30"
      actions={[
        { id: 'later', label: 'Later', icon: <span aria-hidden="true">L</span>, disabled: true },
        { id: 'done', label: 'Done', icon: <span aria-hidden="true">D</span>, primary: true, onClick: onDone },
        { id: 'focus', label: 'Pause', icon: <span aria-hidden="true">P</span>, pressed: true, onClick: onFocus },
      ]}
    />,
  )
  expect(screen.getByText('3 · Do · 1 of 4')).toBeTruthy()
  expect(screen.getByText('24:10')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Open Call the dentist' }))
  expect(onOpen).toHaveBeenCalledTimes(1)

  expect((screen.getByRole('button', { name: 'Later' }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Done' }))
  expect(onDone).toHaveBeenCalledTimes(1)

  const pause = screen.getByRole('button', { name: 'Pause' })
  expect(pause.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(pause)
  expect(onFocus).toHaveBeenCalledTimes(1)
})

test('ChipStrip exposes pressed state and toggles the clicked item', () => {
  const onToggle = vi.fn()
  render(
    <ChipStrip
      aria-label="Place"
      items={[
        { value: 'home', label: 'Home', pressed: true },
        { value: 'work', label: 'Work', pressed: false },
      ]}
      onToggle={onToggle}
    />,
  )
  const home = screen.getByRole('button', { name: 'Home' })
  const work = screen.getByRole('button', { name: 'Work' })
  expect(home.getAttribute('aria-pressed')).toBe('true')
  expect(work.getAttribute('aria-pressed')).toBe('false')
  fireEvent.click(work)
  expect(onToggle).toHaveBeenCalledWith('work')
})

test('FocusCard and Empty render optional art slots marked aria-hidden', () => {
  const { container } = render(
    <>
      <FocusCard aria-label="Now" title="Write notes" art={<svg data-testid="card-art" />} />
      <Empty title="Clear" art={<svg data-testid="empty-art" />} />
    </>,
  )
  const cardArt = container.querySelector('[data-slot="focus-card-art"]')
  const emptyArt = container.querySelector('[data-slot="empty-art"]')
  expect(cardArt?.getAttribute('aria-hidden')).toBe('true')
  expect(cardArt?.querySelector('[data-testid="card-art"]')).toBeTruthy()
  expect(emptyArt?.getAttribute('aria-hidden')).toBe('true')
  expect(emptyArt?.querySelector('[data-testid="empty-art"]')).toBeTruthy()
})
