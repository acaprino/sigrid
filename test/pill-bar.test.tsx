// `PillBar`: floating steps at the foot, current page marked, counts shown above zero, optional trailing action.
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { AppShell, PillBar } from '../src/layout'
import { ScrollArea } from '../src/primitives/layout'

const ITEMS = [
  { value: 'capture', label: 'Capture', count: 0 },
  { value: 'decide', label: 'Decide', count: 4 },
  { value: 'do', label: 'Do', count: 2 },
]

test('marks the active step with aria-current="page" and notifies on click', () => {
  const onValueChange = vi.fn()
  render(<PillBar aria-label="Steps" items={ITEMS} value="decide" onValueChange={onValueChange} />)
  const nav = screen.getByRole('navigation', { name: 'Steps' })
  const buttons = within(nav).getAllByRole('button')
  expect(buttons.map((b) => b.getAttribute('aria-current'))).toEqual([null, 'page', null])
  expect(buttons[0]!.textContent).toBe('Capture')
  expect(buttons[1]!.textContent).toContain('4')
  fireEvent.click(buttons[2]!)
  expect(onValueChange).toHaveBeenCalledWith('do')
})

test('trailing action triggers its handler and reflects active state when browsing outside the steps', () => {
  const onMore = vi.fn()
  render(
    <PillBar
      aria-label="Steps"
      items={ITEMS}
      value="other"
      onValueChange={() => {}}
      action={{ label: 'More', icon: <span aria-hidden="true">+</span>, active: true, hasPopup: 'dialog', onClick: onMore }}
    />,
  )
  const more = screen.getByRole('button', { name: 'More' })
  expect(more.getAttribute('aria-current')).toBe('page')
  expect(more.getAttribute('aria-haspopup')).toBe('dialog')
  fireEvent.click(more)
  expect(onMore).toHaveBeenCalledTimes(1)
})

test('tapping the already-active step fires onReselect and scrolls AppShell content to top', () => {
  const onValueChange = vi.fn()
  const onReselect = vi.fn()
  const scrollTo = vi.fn()
  render(
    <AppShell
      contentLabel="Work"
      bottomBar={<PillBar aria-label="Steps" items={ITEMS} value="decide" onValueChange={onValueChange} onReselect={onReselect} />}
    >
      <ScrollArea aria-label="Outer">
        <ScrollArea aria-label="Inner">Content</ScrollArea>
        <div hidden><ScrollArea aria-label="Hidden">Hidden content</ScrollArea></div>
      </ScrollArea>
    </AppShell>,
  )
  const content = document.querySelector<HTMLElement>('[data-slot="app-shell-content"]')!
  Object.defineProperty(content, 'scrollTop', { value: 180, configurable: true })
  content.scrollTo = scrollTo
  const outer = screen.getByRole('region', { name: 'Outer' })
  const inner = screen.getByRole('region', { name: 'Inner' })
  outer.scrollTop = 90
  inner.scrollTop = 45
  const resetOuter = vi.fn()
  const resetInner = vi.fn()
  outer.scrollTo = resetOuter
  inner.scrollTo = resetInner

  fireEvent.click(screen.getByRole('button', { name: /Decide/ }))
  expect(onValueChange).not.toHaveBeenCalled()
  expect(onReselect).toHaveBeenCalledWith('decide')
  expect(resetInner).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'instant' })
  expect(resetOuter).not.toHaveBeenCalled()
  expect(scrollTo).not.toHaveBeenCalled()
})
