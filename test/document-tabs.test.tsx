// `DocumentTabs` under what it opens (`edge="top"`): the chosen tab hangs from the panel above it, the chosen tab pressed
// again is heard apart from a choice, and a tab tells a state of its document with a dot and keeps its × while it cannot close.
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { DocumentTab, DocumentTabs, type DocumentTabsProps } from '../src/layout'

function Strip(props: Partial<DocumentTabsProps> & { onClose?: () => void; closeDisabled?: boolean }) {
  const { onClose = () => {}, closeDisabled, ...strip } = props
  return (
    <DocumentTabs aria-label="Open drafts" value="a" onValueChange={() => {}} {...strip}>
      <DocumentTab value="a" onClose={onClose} closeDisabled={closeDisabled} aria-expanded>
        Reply
      </DocumentTab>
      <DocumentTab value="b" tone="accent" onClose={onClose}>
        Quote
      </DocumentTab>
    </DocumentTabs>
  )
}

const itemOf = (name: string) => screen.getByRole('tab', { name }).closest<HTMLElement>('[data-slot="document-tab"]')!
const fillets = (name: string) => Array.from(itemOf(name).querySelectorAll('[data-slot="document-tab-fillet"]')).map((el) => el.getAttribute('data-side'))

describe('DocumentTabs', () => {
  test('attached over its sheet by default: the edge, the surface and the first tab flush with the sheet', () => {
    const { container } = render(<Strip appearance="attached" />)
    const root = container.querySelector('[data-slot="document-tabs"]')!
    expect(screen.getByRole('tab', { name: 'Reply' }).hasAttribute('aria-controls')).toBe(false)
    expect(root.getAttribute('data-edge')).toBe('bottom')
    expect(root.getAttribute('data-surface')).toBe('paper')
    expect(itemOf('Reply').className).toContain('rounded-t-lg')
    expect(itemOf('Reply').className).toContain('bg-paper')
    expect(itemOf('Reply').querySelector('[data-slot="document-tab-accent"]')!.className).toContain('top-0')
    // Both corners are in the page; the start one of the first tab is hidden by its class.
    expect(fillets('Reply')).toEqual(['start', 'end'])
    expect(itemOf('Reply').querySelector('[data-side="start"]')!.className).toContain('group-first/document-tab:hidden')
  })

  test('under what it opens the chosen tab hangs from a raised panel, with its bar at its foot', () => {
    const { container } = render(<Strip appearance="attached" edge="top" surface="raised" flush="none" />)
    const root = container.querySelector('[data-slot="document-tabs"]')!
    expect(root.getAttribute('data-edge')).toBe('top')
    expect(root.getAttribute('data-surface')).toBe('raised')
    expect(root.className).toContain('-mt-px')
    // The room of a corner between two tabs: the chosen tab's curve never covers the cross beside it.
    expect(screen.getByRole('tablist').className).toContain('gap-(--radius-lg)')
    const item = itemOf('Reply')
    expect(item.className).toContain('rounded-b-lg')
    expect(item.className).toContain('border-b')
    expect(item.className).toContain('bg-raised')
    expect(item.className).not.toContain('bg-paper')
    expect(item.querySelector('[data-slot="document-tab-accent"]')!.className).toContain('bottom-0')
    expect(fillets('Reply')).toEqual(['start', 'end'])
    for (const fillet of item.querySelectorAll('[data-slot="document-tab-fillet"]')) {
      expect(fillet.className).toContain('top-0')
      expect(fillet.querySelector('svg')!.getAttribute('class')).toContain('-scale-y-100')
      expect(fillet.querySelector('path:last-child')!.getAttribute('class')).toBe('fill-raised')
      expect(fillet.className).not.toContain('group-first/document-tab:hidden')
    }
  })

  test('a sheet that follows its tab: the chosen tab draws no start corner', () => {
    render(<Strip appearance="attached" edge="top" flush="chosen" />)
    expect(fillets('Reply')).toEqual(['end'])
  })

  test('the pill look carries no edge or surface', () => {
    const { container } = render(<Strip edge="top" surface="raised" />)
    const root = container.querySelector('[data-slot="document-tabs"]')!
    expect(root.getAttribute('data-appearance')).toBe('pill')
    expect(root.hasAttribute('data-edge')).toBe(false)
    expect(root.hasAttribute('data-surface')).toBe(false)
  })

  test('the chosen tab pressed again is heard apart, by a click, Enter and Space, and is no choice', () => {
    const onReselect = vi.fn()
    const onValueChange = vi.fn()
    render(<Strip onReselect={onReselect} onValueChange={onValueChange} activation="manual" />)
    const chosen = screen.getByRole('tab', { name: 'Reply' })
    expect(chosen.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(chosen)
    expect(onReselect).toHaveBeenLastCalledWith('a')
    fireEvent.keyDown(chosen, { key: 'Enter' })
    fireEvent.keyDown(chosen, { key: ' ' })
    expect(onReselect).toHaveBeenCalledTimes(3)
    fireEvent.keyDown(chosen, { key: 'ArrowRight' })
    expect(onReselect).toHaveBeenCalledTimes(3)
    expect(onValueChange).not.toHaveBeenCalled()
    // Another tab is a choice, never a press again.
    fireEvent.click(screen.getByRole('tab', { name: 'Quote' }))
    expect(onReselect).toHaveBeenCalledTimes(3)
  })

  test('without onReselect a press on the chosen tab reaches the caller’s own handler and nothing else', () => {
    const onClick = vi.fn()
    render(
      <DocumentTabs value="a" onValueChange={() => {}}>
        <DocumentTab value="a" onClick={onClick}>
          Reply
        </DocumentTab>
      </DocumentTabs>,
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Reply' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  test('a state is a dot after the title, and a tab that cannot close now keeps its ×, disabled', () => {
    const onClose = vi.fn()
    render(<Strip onClose={onClose} closeDisabled />)
    const dot = screen.getByRole('tab', { name: 'Quote' }).querySelector('[data-slot="dot"]')!
    expect(dot.className).toContain('bg-accent-mark')
    expect(dot.previousElementSibling?.textContent).toBe('Quote')
    // The title can be cut with an ellipsis, and keeps the width of its semibold self.
    expect(dot.previousElementSibling?.getAttribute('data-label')).toBe('Quote')
    expect(dot.previousElementSibling?.firstElementChild?.className).toContain('truncate')
    expect(screen.getByRole('tab', { name: 'Reply' }).querySelector('[data-slot="dot"]')).toBeNull()

    const cross = screen.getByRole('button', { name: 'Close Reply', hidden: true }) as HTMLButtonElement
    expect(cross.disabled).toBe(true)
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Reply' }), { key: 'Delete' })
    fireEvent(itemOf('Reply'), new MouseEvent('auxclick', { bubbles: true, button: 1 }))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Quote' }), { key: 'Delete' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('the plus shows the key that does the same in its tip, and the ids go to the tabs', () => {
    render(<Strip onAdd={() => {}} addLabel="New draft" addShortcut="N" ids={{ trigger: (value) => `draft-tab-${value}`, content: (value) => `draft-panel-${value}` }} />)
    expect(screen.getByRole('button', { name: 'New draft' })).toBeTruthy()
    const tab = screen.getByRole('tab', { name: 'Reply' })
    expect(tab.id).toBe('draft-tab-a')
    expect(tab.getAttribute('aria-controls')).toBe('draft-panel-a')
  })
})
