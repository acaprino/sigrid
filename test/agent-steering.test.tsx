// `AgentSteering`: an agent steered while it runs. What matters: a note either waits (Enter, the button) or is applied
// at once (Ctrl+Enter, «Now»), the app is told which, the run's one button pauses and resumes in the same place, an
// ended run turns the field and the button off, and what happened is said to screen readers.
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { systemMotion } from './helpers'
import { AgentSteering, PromptInput, type SteeringStep } from '../src/assemblies'

const STEPS: SteeringStep[] = [
  { id: 'list', label: 'List the files', status: 'done' },
  { id: 'read', label: 'Read the code', status: 'running', notes: [{ id: 'n0', text: 'Skip dist' }] },
  { id: 'link', label: 'Link the calls' },
]
const QUEUE = [{ id: 'n1', text: 'Count the tests' }]
const said = (container: HTMLElement) => container.querySelector('[data-slot="agent-steering-said"]')!.textContent

function trackNoteAnimation() {
  const animate = vi.fn(() => ({ cancel: vi.fn() }))
  const saved = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate')
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate })
  return {
    animate,
    restore() {
      if (saved) Object.defineProperty(HTMLElement.prototype, 'animate', saved)
      else Reflect.deleteProperty(HTMLElement.prototype, 'animate')
    },
  }
}

describe('AgentSteering', () => {
  test('the plan is an ordered list, the step under way is current and shows the note it took', () => {
    render(<AgentSteering title="Map" steps={STEPS} queue={[]} onQueue={() => {}} />)
    const items = screen.getByRole('list', { name: 'Plan' }).querySelectorAll('[data-slot="step"]')
    expect(Array.from(items).map((item) => item.getAttribute('aria-current'))).toEqual([null, 'step', null])
    expect(items[1]!.textContent).toContain('Note: Skip dist')
  })

  test('Enter puts a note in the queue, Ctrl+Enter applies it now; the field empties and says which', () => {
    const onQueue = vi.fn()
    const onInterrupt = vi.fn()
    const { container } = render(<AgentSteering title="Map" steps={STEPS} queue={[]} onQueue={onQueue} onInterrupt={onInterrupt} />)
    const field = screen.getByRole('textbox', { name: 'Steer the agent' }) as HTMLTextAreaElement
    fireEvent.change(field, { target: { value: ' later ' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(onQueue).toHaveBeenCalledWith('later')
    expect(field.value).toBe('')
    expect(said(container)).toBe('Queued for the next step')
    fireEvent.change(field, { target: { value: 'at once' } })
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(onInterrupt).toHaveBeenCalledWith('at once', undefined)
    expect(onQueue).toHaveBeenCalledTimes(1)
    expect(field.value).toBe('')
    expect(said(container)).toBe('Applied to the step under way')
  })

  test('an empty note is neither queued nor applied', () => {
    const onQueue = vi.fn()
    const onInterrupt = vi.fn()
    render(<AgentSteering title="Map" steps={STEPS} queue={[]} onQueue={onQueue} onInterrupt={onInterrupt} />)
    const field = screen.getByRole('textbox')
    fireEvent.change(field, { target: { value: '   ' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(onQueue).not.toHaveBeenCalled()
    expect(onInterrupt).not.toHaveBeenCalled()
    expect((screen.getByRole('button', { name: 'Now' }) as HTMLButtonElement).disabled).toBe(true)
  })

  test('the button «Now» of the field applies the text written', () => {
    const onInterrupt = vi.fn()
    render(<AgentSteering title="Map" steps={STEPS} queue={[]} onQueue={() => {}} onInterrupt={onInterrupt} />)
    const field = screen.getByRole('textbox') as HTMLTextAreaElement
    fireEvent.change(field, { target: { value: 'stop reading tests' } })
    fireEvent.click(screen.getByRole('button', { name: 'Now' }))
    expect(onInterrupt).toHaveBeenCalledWith('stop reading tests', undefined)
    expect(field.value).toBe('')
  })

  test('a note that waits can be applied now, with its id, or taken away', () => {
    const onInterrupt = vi.fn()
    const onRemove = vi.fn()
    const { container } = render(<AgentSteering title="Map" steps={STEPS} queue={QUEUE} onQueue={() => {}} onInterrupt={onInterrupt} onRemove={onRemove} />)
    expect(screen.getByRole('list', { name: 'Waiting for the next step' }).textContent).toContain('Count the tests')
    fireEvent.click(screen.getByRole('button', { name: 'Apply now: Count the tests' }))
    expect(onInterrupt).toHaveBeenCalledWith('Count the tests', 'n1')
    fireEvent.click(screen.getByRole('button', { name: 'Remove: Count the tests' }))
    expect(onRemove).toHaveBeenCalledWith('n1')
    expect(said(container)).toBe('Removed from the queue')
  })

  test('without onInterrupt notes only wait: no «Now», and Ctrl+Enter queues as Enter does', () => {
    const onQueue = vi.fn()
    render(<AgentSteering title="Map" steps={STEPS} queue={QUEUE} onQueue={onQueue} />)
    expect(screen.queryByRole('button', { name: /now/i })).toBeNull()
    const field = screen.getByRole('textbox')
    fireEvent.change(field, { target: { value: 'x' } })
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(onQueue).toHaveBeenCalledWith('x')
  })

  test('one button pauses and resumes; an ended run turns it and the field off, and says why', () => {
    const onPause = vi.fn()
    const onResume = vi.fn()
    const props = { title: 'Map', steps: STEPS, queue: [], onQueue: () => {}, onPause, onResume }
    const { rerender } = render(<AgentSteering {...props} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(onPause).toHaveBeenCalledTimes(1)
    rerender(<AgentSteering {...props} status="paused" />)
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    expect(onResume).toHaveBeenCalledTimes(1)
    rerender(<AgentSteering {...props} status="done" />)
    const pause = screen.getByRole('button', { name: /Pause/ })
    expect(pause.getAttribute('aria-disabled') === 'true' || (pause as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).disabled).toBe(true)
  })

  test('a note a step takes after the first paint is said once', () => {
    const props = { title: 'Map', queue: [], onQueue: () => {} }
    const { container, rerender } = render(<AgentSteering {...props} steps={STEPS} />)
    expect(said(container)).toBe('')
    rerender(<AgentSteering {...props} steps={STEPS.map((step) => (step.id === 'link' ? { ...step, notes: [{ id: 'n1', text: 'Count the tests' }] } : step))} />)
    expect(said(container)).toBe('A note was taken by the step Link the calls')
  })

  test('a step that failed is retried from there, by its id', () => {
    const onRetry = vi.fn()
    render(<AgentSteering title="Map" steps={[STEPS[0]!, { ...STEPS[1]!, status: 'error' }]} queue={[]} onQueue={() => {}} onRetry={onRetry} />)
    fireEvent.click(screen.getByRole('button', { name: 'Retry from here' }))
    expect(onRetry).toHaveBeenCalledWith('read')
  })
})

describe('AgentSteering, its movement', () => {
  test('only a previously queued ID gets a destination cue when a step confirms it', () => {
    systemMotion(false)
    const { animate, restore } = trackNoteAnimation()
    try {
      const props = { title: 'Map', onQueue: () => {}, animated: true }
      const duplicateText = STEPS.map((step) => step.id === 'link' ? { ...step, notes: [{ id: 'different-id', text: QUEUE[0]!.text }] } : step)
      const confirmed = duplicateText.map((step) => step.id === 'link' ? { ...step, notes: [...step.notes!, ...QUEUE] } : step)
      const { rerender } = render(<AgentSteering {...props} steps={STEPS} queue={QUEUE} />)
      expect(animate).not.toHaveBeenCalled()
      rerender(<AgentSteering {...props} steps={duplicateText} queue={QUEUE} />)
      expect(animate).not.toHaveBeenCalled()
      rerender(<AgentSteering {...props} steps={duplicateText} queue={[]} />)
      expect(animate).not.toHaveBeenCalled()

      // The note was confirmed after leaving the queue. There is no source to move from.
      rerender(<AgentSteering {...props} steps={confirmed} queue={[]} />)
      expect(animate).toHaveBeenCalledTimes(1)
      expect(animate).toHaveBeenCalledWith(expect.objectContaining({ scale: expect.any(Array) }), expect.anything())
      expect(screen.getAllByText(QUEUE[0]!.text)).toHaveLength(2)
      rerender(<AgentSteering {...props} steps={confirmed} queue={[]} />)
      expect(animate).toHaveBeenCalledTimes(1)
    } finally {
      vi.unstubAllGlobals()
      restore()
    }
  })

  test('a nearby visible queue mark transfers to its step while the draft keeps focus', () => {
    systemMotion(false)
    const { animate, restore } = trackNoteAnimation()
    const readBounds = HTMLElement.prototype.getBoundingClientRect
    const bounds = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.hasAttribute('data-note-from')) return new DOMRect(30, 90, 12, 12)
      if (this.hasAttribute('data-note-to')) return new DOMRect(42, 48, 12, 12)
      return readBounds.call(this)
    })
    try {
      const props = { title: 'Map', onQueue: () => {}, animated: true }
      const confirmed = STEPS.map((step) => step.id === 'link' ? { ...step, notes: QUEUE } : step)
      const { rerender } = render(<AgentSteering {...props} steps={STEPS} queue={QUEUE} />)
      const field = screen.getByRole('textbox', { name: 'Steer the agent' })
      field.focus()
      rerender(<AgentSteering {...props} steps={confirmed} queue={[]} />)
      expect(animate).toHaveBeenCalledTimes(1)
      expect(animate).toHaveBeenCalledWith(expect.objectContaining({ translate: expect.any(Array) }), expect.anything())
      expect(screen.getByText(QUEUE[0]!.text)).toBeTruthy()
      expect(document.activeElement).toBe(field)
    } finally {
      vi.unstubAllGlobals()
      bounds.mockRestore()
      restore()
    }
  })

  test('its rows are marked as entering only with motion on, and never at the first paint', async () => {
    systemMotion(false)
    const props = { title: 'Map', steps: STEPS, queue: QUEUE, onQueue: () => {} }
    const { container, rerender } = render(<AgentSteering {...props} animated={false} />)
    const root = () => container.querySelector('[data-slot="agent-steering"]')!
    await waitFor(() => expect(root().hasAttribute('data-entering')).toBe(false))
    rerender(<AgentSteering {...props} animated />)
    await waitFor(() => expect(root().hasAttribute('data-entering')).toBe(true))
    vi.unstubAllGlobals()
  })

  test('a run under way shows the dot of what is running; a paused or ended one does not', () => {
    const props = { title: 'Map', steps: STEPS, queue: [], onQueue: () => {} }
    const { container, rerender } = render(<AgentSteering {...props} />)
    const dot = () => container.querySelector('[data-slot="agent-steering-state"] [data-slot="dot"]')
    expect(dot()).not.toBeNull()
    rerender(<AgentSteering {...props} status="paused" />)
    expect(dot()).toBeNull()
  })
})

describe('PromptInput, the second way to send', () => {
  test('Ctrl+Enter and Cmd+Enter call onSubmitNow; without it they send as Enter does', () => {
    const onSubmit = vi.fn()
    const onSubmitNow = vi.fn()
    const { rerender } = render(<PromptInput onSubmit={onSubmit} onSubmitNow={onSubmitNow} sendLabel="Queue" />)
    const field = screen.getByRole('textbox')
    expect(screen.getByRole('button', { name: 'Queue' })).toBeTruthy()
    fireEvent.change(field, { target: { value: 'a' } })
    fireEvent.keyDown(field, { key: 'Enter', metaKey: true })
    expect(onSubmitNow).toHaveBeenCalledWith('a')
    rerender(<PromptInput onSubmit={onSubmit} />)
    fireEvent.change(field, { target: { value: 'b' } })
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(onSubmit).toHaveBeenCalledWith('b')
  })
})
