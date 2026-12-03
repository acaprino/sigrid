// Behavioral tests for ItemList 3-stage staged exit (leave -> hold -> collapse), Undo cancellation,
// reduced-motion bypass, and ItemRow horizontal swipe-to-act.
import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { CopyButton, ItemList, ItemRow, SWIPE_ROW_THRESHOLD_PX, Steps, Toasts } from '../src/components'
import { Count, Table, TableBody, TableCell, TableRow } from '../src/primitives'
import { DocumentTab, DocumentTabs } from '../src/layout'
import { AttachmentsSection, Conversation, type AttachmentView } from '../src/assemblies'
import { InteractionProvider, useInteractionEvents, type InteractionEvent } from '../src'
import { systemMotion } from './helpers'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('ItemList staged exit choreography', () => {
  test('removed row runs leave -> hold -> collapse -> unmount with inert/aria-hidden', () => {
    vi.useFakeTimers()
    systemMotion(false)
    const { rerender, container } = render(
      <ItemList aria-label="Tasks" animated exitHoldMs={280}>
        <ItemRow key="a" title="First" />
        <ItemRow key="b" title="Second" />
      </ItemList>,
    )

    rerender(
      <ItemList aria-label="Tasks" animated exitHoldMs={280}>
        <ItemRow key="b" title="Second" />
      </ItemList>,
    )

    const exitEl = () => container.querySelector('[data-slot="item-exit"]')
    expect(exitEl()?.getAttribute('data-phase')).toBe('leave')
    expect(exitEl()?.getAttribute('aria-hidden')).toBe('true')
    expect(exitEl()?.hasAttribute('inert')).toBe(true)

    act(() => {
      vi.advanceTimersByTime(150)
    })
    expect(exitEl()?.getAttribute('data-phase')).toBe('hold')

    act(() => {
      vi.advanceTimersByTime(280)
    })
    expect(exitEl()?.getAttribute('data-phase')).toBe('collapse')

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(exitEl()).toBeNull()
    expect(screen.getByText('Second')).toBeTruthy()
  })

  test('re-inserting a key during hold (Undo) cancels exit immediately', () => {
    vi.useFakeTimers()
    systemMotion(false)
    const { rerender, container } = render(
      <ItemList aria-label="Tasks" animated exitHoldMs={300}>
        <ItemRow key="a" title="First" />
        <ItemRow key="b" title="Second" />
      </ItemList>,
    )

    rerender(
      <ItemList aria-label="Tasks" animated exitHoldMs={300}>
        <ItemRow key="b" title="Second" />
      </ItemList>,
    )
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(container.querySelector('[data-slot="item-exit"]')?.getAttribute('data-phase')).toBe('hold')

    rerender(
      <ItemList aria-label="Tasks" animated exitHoldMs={300}>
        <ItemRow key="a" title="First" />
        <ItemRow key="b" title="Second" />
      </ItemList>,
    )
    expect(container.querySelector('[data-slot="item-exit"]')).toBeNull()
    expect(screen.getByRole('button', { name: 'First' })).toBeTruthy()
  })

  test('Undo during collapse restores a single live row and clears the previous exit', () => {
    vi.useFakeTimers()
    systemMotion(false)
    const restoredAction = vi.fn()
    const animation = { onfinish: null as (() => void) | null, cancel: vi.fn() }
    const animate = vi.fn((_frames: Keyframe[]) => animation)
    const originalAnimate = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate')
    Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate })
    const list = (first: boolean) => (
      <ItemList aria-label="Tasks" animated exitHoldMs={280}>
        {first && <ItemRow key="a" title="First" onClick={restoredAction} />}
        <ItemRow key="b" title="Second" />
      </ItemList>
    )
    try {
      const { rerender, container } = render(list(true))
      rerender(list(false))
      act(() => vi.advanceTimersByTime(150))
      act(() => vi.advanceTimersByTime(280))
      act(() => vi.advanceTimersByTime(100))
      const exiting = container.querySelector<HTMLElement>('[data-slot="item-exit"]')!
      expect(exiting.getAttribute('data-phase')).toBe('collapse')
      const visibleBox = new DOMRect(0, 0, 120, 21)
      vi.spyOn(exiting, 'getBoundingClientRect').mockReturnValue(visibleBox)
      const exitContent = exiting.firstElementChild as HTMLElement
      exitContent.style.opacity = '0.2'

      rerender(list(true))
      expect(animate).toHaveBeenCalledTimes(1)
      expect(animate.mock.calls[0]?.[0][0]).toMatchObject({ height: `${visibleBox.height}px`, opacity: exitContent.style.opacity })
      const restored = screen.getByRole('button', { name: 'First' })
      expect(screen.getAllByText('First')).toHaveLength(1)
      restored.focus()
      fireEvent.click(restored)
      expect(restoredAction).toHaveBeenCalledTimes(1)

      animation.onfinish?.()
      expect(screen.getByRole('button', { name: 'First' })).toBe(restored)
      expect(document.activeElement).toBe(restored)

      rerender(list(false))
      act(() => vi.advanceTimersByTime(100))
      expect(container.querySelector('[data-slot="item-exit"]')?.getAttribute('data-phase')).toBe('leave')
    } finally {
      if (originalAnimate) Object.defineProperty(HTMLElement.prototype, 'animate', originalAnimate)
      else Reflect.deleteProperty(HTMLElement.prototype, 'animate')
    }
  })

  test('with prefers-reduced-motion or animated={false}, removed row unmounts at once', () => {
    systemMotion(true)
    const { rerender, container } = render(
      <ItemList aria-label="Tasks" animated exitHoldMs={300}>
        <ItemRow key="a" title="First" />
        <ItemRow key="b" title="Second" />
      </ItemList>,
    )
    rerender(
      <ItemList aria-label="Tasks" animated exitHoldMs={300}>
        <ItemRow key="b" title="Second" />
      </ItemList>,
    )
    expect(container.querySelector('[data-slot="item-exit"]')).toBeNull()
    expect(screen.queryByText('First')).toBeNull()
  })
})

describe('ItemRow swipe-to-act', () => {
  test('dragging past threshold arms rail, emits detent + commit, and fires onAction on release', () => {
    systemMotion(false)
    const onDelete = vi.fn()
    const events: InteractionEvent[] = []
    function Recorder() {
      useInteractionEvents((e) => events.push(e))
      return null
    }
    const { container } = render(
      <InteractionProvider>
        <Recorder />
        <ItemList aria-label="Tasks" animated>
          <ItemRow
            key="a"
            title="Pay rent"
            swipe={{ end: { label: 'Delete', icon: 'delete', tone: 'destructive', onAction: onDelete } }}
          />
        </ItemList>
      </InteractionProvider>,
    )

    const shell = container.querySelector('[data-slot="item-row-swipe"]')!
    fireEvent.pointerDown(shell, { pointerId: 1, button: 0, clientX: 200, clientY: 20 })
    fireEvent.pointerMove(shell, { pointerId: 1, clientX: 200 - (SWIPE_ROW_THRESHOLD_PX + 10), clientY: 20 })

    const rail = container.querySelector('[data-slot="item-row-swipe-rail"]')
    expect(rail?.getAttribute('data-armed')).toBe('true')
    expect(events.some((e) => e.kind === 'detent' && e.label === 'Delete')).toBe(true)

    fireEvent.pointerUp(shell, { pointerId: 1, clientX: 200 - (SWIPE_ROW_THRESHOLD_PX + 10), clientY: 20 })
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(events.some((e) => e.kind === 'commit' && e.tone === 'delete' && e.label === 'Delete')).toBe(true)
  })

  test('releasing before threshold cancels without firing onAction', () => {
    systemMotion(false)
    const onDelete = vi.fn()
    const { container } = render(
      <ItemList aria-label="Tasks" animated>
        <ItemRow
          key="a"
          title="Pay rent"
          swipe={{ end: { label: 'Delete', icon: 'delete', tone: 'destructive', onAction: onDelete } }}
        />
      </ItemList>,
    )

    const shell = container.querySelector('[data-slot="item-row-swipe"]')!
    fireEvent.pointerDown(shell, { pointerId: 2, button: 0, clientX: 200, clientY: 20 })
    fireEvent.pointerMove(shell, { pointerId: 2, clientX: 160, clientY: 20 })
    fireEvent.pointerUp(shell, { pointerId: 2, clientX: 160, clientY: 20 })

    expect(onDelete).not.toHaveBeenCalled()
  })
})

describe('Wave 2 tactile animations', () => {
  test('DocumentTabs holds closed tab width while pointer stays inside strip, then collapses on pointerleave', () => {
    vi.useFakeTimers()
    systemMotion(false)
    function Demo() {
      const [tabs, setTabs] = useState(['a', 'b', 'c'])
      const [active, setActive] = useState<string | null>('a')
      const close = (id: string) => {
        setTabs((prev) => prev.filter((t) => t !== id))
        if (active === id) setActive('c')
      }
      return (
        <DocumentTabs animated value={active} onValueChange={setActive}>
          {tabs.map((id) => (
            <DocumentTab key={id} value={id} onClose={() => close(id)}>
              Doc {id}
            </DocumentTab>
          ))}
        </DocumentTabs>
      )
    }

    const { container } = render(<Demo />)
    const strip = container.querySelector('[data-slot="document-tabs"]')!
    fireEvent.pointerEnter(strip)
    fireEvent.click(screen.getByRole('button', { name: /Close Doc b/i }))

    const spacer = () => container.querySelector('[data-slot="document-tab-spacer"]')
    expect(spacer()?.getAttribute('data-phase')).toBe('hold')
    expect(spacer()?.getAttribute('aria-hidden')).toBe('true')

    // Still holding even after 1 second while pointer stays over the strip.
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(spacer()?.getAttribute('data-phase')).toBe('hold')

    // Leaving the strip collapses smoothly and unmounts after 200ms.
    fireEvent.pointerLeave(strip)
    expect(spacer()?.getAttribute('data-phase')).toBe('collapse')
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(spacer()).toBeNull()
  })

  test('AttachmentsSection runs quick 3-stage exit (leave -> hold -> collapse -> unmount) on removal', () => {
    vi.useFakeTimers()
    systemMotion(false)
    const make = (id: string, title: string): AttachmentView<string> => ({
      id,
      kind: 'file',
      title,
      detail: '12 KB',
      href: null,
      state: 'ready',
      open: null,
      remove: id,
    })
    function Demo() {
      const [list, setList] = useState([make('1', 'Spec.pdf'), make('2', 'Notes.md')])
      return (
        <AttachmentsSection
          animated
          attachments={list}
          onAction={(id) => setList((prev) => prev.filter((a) => a.id !== id))}
          onAttach={() => {}}
          maxFileBytes={10_000_000}
          thumbnails={undefined}
          onNeedThumbnail={undefined}
        />
      )
    }

    const { container } = render(<Demo />)
    fireEvent.click(screen.getByRole('button', { name: /Remove.*Spec\.pdf/i }))

    const exit = () => container.querySelector('[data-slot="staged-exit"]')
    expect(exit()?.getAttribute('data-phase')).toBe('leave')
    act(() => {
      vi.advanceTimersByTime(150)
    })
    expect(exit()?.getAttribute('data-phase')).toBe('hold')
    act(() => {
      vi.advanceTimersByTime(180)
    })
    expect(exit()?.getAttribute('data-phase')).toBe('collapse')
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(exit()).toBeNull()
  })

  test('Steps marks lit connectors, Conversation sets post-mount data-entering, and CopyButton marks copied icon', () => {
    systemMotion(false)
    const { container } = render(
      <>
        <Steps aria-label="Setup" orientation="horizontal" current={1} steps={[{ label: 'One' }, { label: 'Two' }, { label: 'Three' }]} />
        <Conversation animated>
          <p>Hello</p>
        </Conversation>
        <CopyButton value="sigrid" animated />
      </>,
    )
    const lines = container.querySelectorAll('[data-slot="step-line"]')
    expect(lines[0]?.hasAttribute('data-lit')).toBe(true)
    expect(lines[1]?.hasAttribute('data-lit')).toBe(false)
    expect(container.querySelector('[data-slot="conversation-content"]')?.hasAttribute('data-entering')).toBe(true)
    expect(container.querySelector('[data-slot="copy-button-icon"]')).not.toBeNull()
  })
})

describe('Wave 3 tactile animations', () => {
  test('Toasts renders hover-pausable countdown bar on timed notices and supports horizontal swipe-to-dismiss', async () => {
    systemMotion(false)
    const onDismiss = vi.fn()
    const { container } = render(
      <Toasts
        inline
        durationMs={5000}
        onDismiss={onDismiss}
        items={[
          { id: 'ok', text: 'Archived', undo: { onClick: () => {} } },
          { id: 'err', text: 'Failed', kind: 'error' },
        ]}
      />,
    )
    // Wait for Ark's toast store microtask to mount items.
    await act(async () => {
      await Promise.resolve()
    })

    const bars = container.querySelectorAll('[data-slot="toast-progress"]')
    // Only the timed non-error toast renders a countdown bar.
    expect(bars).toHaveLength(1)

    const roots = container.querySelectorAll('[data-scope="toast"][data-part="root"]')
    const timedRoot = Array.from(roots).find((el) => el.textContent?.includes('Archived'))!
    fireEvent.pointerDown(timedRoot, { pointerId: 9, button: 0, clientX: 100, clientY: 20 })
    fireEvent.pointerMove(timedRoot, { pointerId: 9, clientX: 200, clientY: 20 })
    fireEvent.pointerUp(timedRoot, { pointerId: 9, clientX: 200, clientY: 20 })

    expect(onDismiss).toHaveBeenCalledWith('ok')
  })

  test('TableBody animated runs 3-stage exit (leave -> hold -> collapse -> unmount) on removed keyed rows', () => {
    vi.useFakeTimers()
    systemMotion(false)
    const { rerender, container } = render(
      <Table aria-label="Items">
        <TableBody animated exitHoldMs={220}>
          <TableRow key="r1">
            <TableCell>Row 1</TableCell>
          </TableRow>
          <TableRow key="r2">
            <TableCell>Row 2</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    )

    rerender(
      <Table aria-label="Items">
        <TableBody animated exitHoldMs={220}>
          <TableRow key="r2">
            <TableCell>Row 2</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    )

    const exit = () => container.querySelector('[data-slot="table-row-exit"]')
    expect(exit()?.getAttribute('data-phase')).toBe('leave')
    act(() => {
      vi.advanceTimersByTime(150)
    })
    expect(exit()?.getAttribute('data-phase')).toBe('hold')
    act(() => {
      vi.advanceTimersByTime(220)
    })
    expect(exit()?.getAttribute('data-phase')).toBe('collapse')
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(exit()).toBeNull()
  })

  test('Count automatically rolls on post-mount value change when animated, and opts out with rolling={false}', () => {
    systemMotion(false)
    const { rerender, container } = render(<Count value={3} animated />)
    expect(container.querySelector('[data-slot="count"]')?.hasAttribute('data-rolling')).toBe(false)

    rerender(<Count value={4} animated />)
    expect(container.querySelector('[data-slot="count"]')?.hasAttribute('data-rolling')).toBe(true)

    rerender(<Count value={5} animated rolling={false} />)
    expect(container.querySelector('[data-slot="count"]')?.hasAttribute('data-rolling')).toBe(false)
  })
})
