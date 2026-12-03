// `SheetPile`: the open page above, the other pages as heads at the foot; a press on a head asks for that page.
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { InteractionProvider, MOTION_SPRING, MOTION_TRAVEL, springEasing, useInteractionEvents, type InteractionEvent } from '../src'
import { SheetPile } from '../src/layout'

const ITEMS = [
  { value: 'capture', title: 'Capture', description: 'Empty your head' },
  { value: 'decide', title: 'Decide', description: '3 thoughts wait', count: 3 },
  { value: 'do', title: 'Do', description: 'Read the contract', count: 0 },
]

test('the open page is a region named by its head; the others wait at the foot, in their order', () => {
  render(
    <SheetPile aria-label="Steps" items={ITEMS} value="decide" onValueChange={() => {}}>
      <p>the page</p>
    </SheetPile>,
  )
  expect(within(screen.getByRole('region', { name: 'Decide' })).getByText('the page')).toBeTruthy()
  const heads = within(screen.getByRole('navigation', { name: 'Steps' })).getAllByRole('button')
  expect(heads.map((head) => head.textContent)).toEqual(['CaptureEmpty your head', 'DoRead the contract'])
})

test('a press on a head asks for its page; a count is shown only above zero', () => {
  const onValueChange = vi.fn()
  render(
    <SheetPile aria-label="Steps" items={ITEMS} value="capture" onValueChange={onValueChange}>
      <p>the page</p>
    </SheetPile>,
  )
  const [decide, todo] = within(screen.getByRole('navigation', { name: 'Steps' })).getAllByRole('button')
  expect(decide!.textContent).toContain('3')
  expect(todo!.textContent).toBe('DoRead the contract')
  fireEvent.click(todo!)
  expect(onValueChange).toHaveBeenCalledWith('do')
})

test('a page outside the items leaves every head at the foot', () => {
  render(
    <SheetPile aria-label="Steps" items={ITEMS} value="elsewhere" onValueChange={() => {}}>
      <p>the page</p>
    </SheetPile>,
  )
  expect(within(screen.getByRole('navigation', { name: 'Steps' })).getAllByRole('button')).toHaveLength(3)
})

test("the toolkit's spring settles in under 400 ms and overshoots by less than two parts in a hundred", () => {
  const { ms, linear } = springEasing(MOTION_SPRING)
  const points = linear.slice('linear('.length, -1).split(', ').map(Number)
  expect(ms).toBeGreaterThan(300)
  expect(ms).toBeLessThan(400)
  expect(points[0]).toBe(0)
  expect(points[points.length - 1]).toBe(1)
  expect(Math.max(...points)).toBeLessThan(1.02)
})

test('with swipe enabled, a horizontal touch swipe moves to the adjacent sheet and ignores inputs', () => {
  const onValueChange = vi.fn()
  render(
    <SheetPile aria-label="Steps" items={ITEMS} value="decide" onValueChange={onValueChange} swipe>
      <p>card</p>
      <textarea aria-label="Thought" />
    </SheetPile>,
  )
  const page = screen.getByRole('region', { name: 'Decide' })
  fireEvent.touchStart(page, { touches: [{ clientX: 220, clientY: 100 }] })
  fireEvent.touchMove(page, { touches: [{ clientX: 100, clientY: 104 }] })
  fireEvent.touchEnd(page, { changedTouches: [{ clientX: 100, clientY: 104 }] })
  expect(onValueChange).toHaveBeenCalledWith('do')

  onValueChange.mockClear()
  const box = screen.getByRole('textbox', { name: 'Thought' })
  fireEvent.touchStart(box, { touches: [{ clientX: 100, clientY: 100 }] })
  fireEvent.touchEnd(box, { changedTouches: [{ clientX: 240, clientY: 102 }] })
  expect(onValueChange).not.toHaveBeenCalled()
})

test('horizontal touch drag tracks the finger live, emits a detent at threshold, and settles back when released early', () => {
  const onValueChange = vi.fn()
  const events: InteractionEvent[] = []
  function Spy() {
    useInteractionEvents((e) => events.push(e))
    return null
  }
  render(
    <InteractionProvider>
      <Spy />
      <SheetPile aria-label="Steps" items={ITEMS} value="decide" onValueChange={onValueChange} swipe>
        <p>card</p>
      </SheetPile>
    </InteractionProvider>,
  )
  const page = screen.getByRole('region', { name: 'Decide' })
  fireEvent.touchStart(page, { touches: [{ clientX: 200, clientY: 100 }] })
  fireEvent.touchMove(page, { touches: [{ clientX: 170, clientY: 102 }] })
  expect(page.getAttribute('data-swiping')).toBe('drag')
  expect(page.style.transform).toMatch(/^translate3d\(-/)
  fireEvent.touchEnd(page, { changedTouches: [{ clientX: 170, clientY: 102 }] })
  expect(onValueChange).not.toHaveBeenCalled()
  expect(page.hasAttribute('data-swiping')).toBe(false)
  expect(page.style.transform).toBe('')

  fireEvent.touchStart(page, { touches: [{ clientX: 220, clientY: 100 }] })
  fireEvent.touchMove(page, { touches: [{ clientX: 220 - MOTION_TRAVEL.swipe - 10, clientY: 102 }] })
  expect(events.some((e) => e.kind === 'detent' && e.label === 'sheet-pile.swipe')).toBe(true)
  fireEvent.touchEnd(page, { changedTouches: [{ clientX: 220 - MOTION_TRAVEL.swipe - 10, clientY: 102 }] })
  expect(onValueChange).toHaveBeenCalledWith('do')
})

test('multi-touch and disabling swipes clear an RTL drag, and picking a heading moves focus to the named page', () => {
  const items = ITEMS.map((item) => item.value === 'do' ? { ...item, title: <span>Do</span> } : item)
  const changed = vi.fn()
  function Pile({ swipe = true, value = 'decide' }: { swipe?: boolean; value?: string }) {
    return <SheetPile aria-label="Steps" items={items} value={value} onValueChange={changed} swipe={swipe}>Page</SheetPile>
  }
  const { rerender } = render(<Pile />)
  const page = screen.getByRole('region', { name: 'Decide' })
  page.style.direction = 'rtl'
  const start = { identifier: 1, clientX: 80, clientY: 100 }
  const end = { ...start, clientX: 200 }
  fireEvent.touchStart(page, { touches: [start] })
  fireEvent.touchMove(page, { touches: [end] })
  fireEvent.touchStart(page, { touches: [end, { ...start, identifier: 2 }] })
  expect(page.style.transform).toBe('')
  fireEvent.touchEnd(page, { changedTouches: [end] })
  expect(changed).not.toHaveBeenCalled()

  fireEvent.touchStart(page, { touches: [start] })
  fireEvent.touchMove(page, { touches: [end] })
  fireEvent.touchEnd(page, { changedTouches: [end] })
  expect(changed).toHaveBeenCalledWith('do')
  fireEvent.touchStart(page, { touches: [start] })
  fireEvent.touchMove(page, { touches: [end] })
  rerender(<Pile swipe={false} />)
  expect(page.style.transform).toBe('')

  const head = screen.getByRole('button', { name: /^Do/ })
  head.focus()
  fireEvent.click(head)
  rerender(<Pile value="do" />)
  expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Do' }))
})

test('rapid taps handle aborted view transitions and unmount cleans up data-sheet-pile', async () => {
  const controls: Array<{ resolve: () => void; reject: (err: Error) => void }> = []
  const origStart = document.startViewTransition
  const origMatch = window.matchMedia
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
  document.startViewTransition = ((cb: () => void) => {
    cb()
    return {
      finished: new Promise<void>((resolve, reject) => controls.push({ resolve, reject })),
    } as unknown as ViewTransition
  }) as typeof document.startViewTransition
  try {
    const onValueChange = vi.fn()
    const { unmount } = render(
      <SheetPile aria-label="Steps" items={ITEMS} value="capture" onValueChange={onValueChange} animated>
        <p>the page</p>
      </SheetPile>,
    )
    const [decide, todo] = within(screen.getByRole('navigation', { name: 'Steps' })).getAllByRole('button')
    fireEvent.click(decide!)
    fireEvent.click(todo!)
    expect(document.documentElement.hasAttribute('data-sheet-pile')).toBe(true)
    // First transition is aborted by Chromium when a second starts: rejection must be handled and root mark must stay.
    controls[0]?.reject(new DOMException('Transition was skipped', 'AbortError'))
    await Promise.resolve()
    await Promise.resolve()
    expect(document.documentElement.hasAttribute('data-sheet-pile')).toBe(true)
    controls[1]?.resolve()
    await Promise.resolve()
    await Promise.resolve()
    expect(document.documentElement.hasAttribute('data-sheet-pile')).toBe(false)

    // Unmounting mid-transition must not strand data-sheet-pile on the root.
    fireEvent.click(decide!)
    expect(document.documentElement.hasAttribute('data-sheet-pile')).toBe(true)
    unmount()
    expect(document.documentElement.hasAttribute('data-sheet-pile')).toBe(false)
  } finally {
    document.startViewTransition = origStart
    window.matchMedia = origMatch
    document.documentElement.removeAttribute('data-sheet-pile')
  }
})
