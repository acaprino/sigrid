// The field a message is written in: the pieces the app recognized, coloured under the words by a mirror of the
// text, and the keys of a field written as lines (Enter a new line, Ctrl+Enter sends), with a text only shown. And the
// field where many things are written as lines and kept with a command (`LinesComposer`), on the same mirror.
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { LinesComposer } from '../src/assemblies'
import { PromptInput } from '../src/components'

describe('PromptInput', () => {
  test('colours its marks in a mirror, skips those that do not fit; with enter="newline" Enter makes a new line and Ctrl+Enter sends; a read-only text is not sent', () => {
    const own = { onSubmit: () => {}, onValueChange: () => {} }
    const text = 'Call Ada tomorrow\n'
    const { container, rerender, unmount } = render(<PromptInput {...own} value={text} marks={[]} />)
    const box = screen.getByRole('textbox', { name: 'Message' })
    const mirror = () => container.querySelector('[data-slot="prompt-input-mirror"]')
    expect(mirror()?.getAttribute('aria-hidden')).toBe('true')

    rerender(
      <PromptInput
        {...own}
        value={text}
        marks={[
          { start: 9, end: 17 },
          // A place that is not a number (an app's parse that failed): skipped, and the good marks after it
          // are still drawn in the order of the text.
          { start: Number.NaN, end: 3 },
          { start: 5, end: 8, color: '#297abc' },
          { start: 0, end: 4, color: '#00857a' },
          // Over «Ada», empty, before the text, and past its end (a mark left from an older text): skipped.
          { start: 6, end: 12, color: 'red' },
          { start: 17, end: 17 },
          { start: -1, end: 2 },
          { start: 18, end: 30 },
        ]}
      />,
    )
    const marks = [...(mirror()?.querySelectorAll<HTMLElement>('[data-slot="prompt-input-mark"]') ?? [])]
    // A colour of the palette is drawn as its tint, any other as given, and none as the accent.
    expect(marks.map((mark) => [mark.textContent, mark.getAttribute('data-own-color'), mark.getAttribute('data-hue')])).toEqual([
      ['Call', 'given', null],
      ['Ada', 'hue', 'blue'],
      ['tomorrow', null, null],
    ])
    expect(marks[0]?.style.getPropertyValue('--mark-dot')).toBe('#00857a')
    // The same text, with the empty line a last line break opens in the box.
    expect(mirror()?.textContent).toBe(`${text}\u200b`)
    // The box stays the same element from no piece to the first one, so it keeps the focus and the caret.
    expect(screen.getByRole('textbox', { name: 'Message' })).toBe(box)

    // The text changed under marks that have not caught up yet: those out of it are not drawn.
    rerender(<PromptInput {...own} value="Call" marks={[{ start: 0, end: 4 }, { start: 5, end: 8, color: 'blue' }]} />)
    expect([...(mirror()?.querySelectorAll('[data-slot="prompt-input-mark"]') ?? [])].map((mark) => mark.textContent)).toEqual(['Call'])
    expect(mirror()?.textContent).toBe('Call')

    rerender(<PromptInput {...own} value="Call" />)
    expect(mirror()).toBeNull()
    unmount()

    // A field written as lines: Enter makes a new line, Ctrl+Enter sends once, Ctrl+Shift+Enter the second way.
    const onSubmit = vi.fn()
    const onSubmitNow = vi.fn()
    const lines = render(<PromptInput enter="newline" defaultValue="Buy milk" describedBy="capture-keys" onSubmit={onSubmit} onSubmitNow={onSubmitNow} />)
    const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' })
    expect(field.getAttribute('aria-describedby')).toBe('capture-keys')

    // Enter, with Shift or not, is left to the text box (`true`: not prevented), and a composition keeps it, with Ctrl too.
    expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(true)
    expect(fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })).toBe(true)
    expect(fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true, keyCode: 229 })).toBe(true)
    // The repeats of a key held down are taken and send nothing.
    expect(fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true, repeat: true })).toBe(false)
    expect(onSubmit).not.toHaveBeenCalled()

    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(onSubmit).toHaveBeenCalledWith('Buy milk')
    expect(field.value).toBe('')

    fireEvent.change(field, { target: { value: 'Call Ada\nPay rent\n' } })
    fireEvent.keyDown(field, { key: 'Enter', metaKey: true, shiftKey: true })
    expect(onSubmitNow).toHaveBeenCalledWith('Call Ada\nPay rent')
    expect(onSubmit).toHaveBeenCalledTimes(1)

    // Read-only: the text is shown, and neither the keys nor the button send it.
    lines.rerender(<PromptInput enter="newline" readOnly value="Pay rent" onSubmit={onSubmit} onSubmitNow={onSubmitNow} />)
    expect(field.readOnly).toBe(true)
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Send' }).disabled).toBe(true)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmitNow).toHaveBeenCalledTimes(1)
  })
})

describe('LinesComposer', () => {
  test('Enter makes a new line, Ctrl+Enter runs the primary command and Ctrl+Shift+Enter the secondary, once; the row stays and is off while empty or read-only; marks are drawn; the field never empties itself', () => {
    const keep = vi.fn()
    const sort = vi.fn()
    const onValueChange = vi.fn()
    const own = { onValueChange, primary: { label: 'Keep as is', run: keep }, secondary: { label: 'Sort', run: sort } }
    const { container, rerender } = render(<LinesComposer {...own} value="" marks={[]} />)
    const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Lines' })
    // The keys are the button's own (`aria-keyshortcuts`), not words of its name.
    const primary = screen.getByRole<HTMLButtonElement>('button', { name: 'Keep as is' })
    const secondary = screen.getByRole<HTMLButtonElement>('button', { name: 'Sort' })
    expect(primary.getAttribute('aria-keyshortcuts')).toBe('Control+Enter Meta+Enter')

    // Empty: both commands are there and off, and the keys run nothing.
    expect([primary.disabled, secondary.disabled]).toEqual([true, true])
    // Without tools no empty tools wrapper sits between the commands; narrow containers hide key hints and wrap instead of overflowing.
    const composer = container.querySelector('[data-slot="lines-composer"]')
    const row = container.querySelector('[data-slot="lines-composer-row"]')
    expect(composer?.className).toContain('@container/composer')
    expect(composer?.className).toContain('w-full')
    expect(row?.className).toContain('flex-wrap')
    expect(container.querySelector('[data-slot="lines-composer-tools"]')).toBeNull()
    expect(primary.className).toContain('ms-auto')
    expect([...container.querySelectorAll('[data-slot="kbd"]')].map((kbd) => kbd.className)).toEqual([
      expect.stringContaining('@max-md/composer:hidden'),
      expect.stringContaining('@max-md/composer:hidden'),
    ])
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(keep).not.toHaveBeenCalled()

    const text = 'Call Ada\nPay rent\n'
    rerender(<LinesComposer {...own} value={text} marks={[{ start: 5, end: 8, color: 'blue' }, { start: 30, end: 34 }]} />)
    // The same box and the same buttons, in the same order, now on.
    expect(screen.getByRole('textbox', { name: 'Lines' })).toBe(field)
    expect(screen.getAllByRole('button')).toEqual([secondary, primary])
    expect([primary.disabled, secondary.disabled]).toEqual([false, false])
    const mirror = container.querySelector('[data-slot="lines-composer-mirror"]')
    expect([...(mirror?.querySelectorAll('[data-slot="lines-composer-mark"]') ?? [])].map((mark) => [mark.textContent, mark.getAttribute('data-hue')])).toEqual([['Ada', 'blue']])
    expect(mirror?.textContent).toBe(`${text}\u200b`)

    // Enter, with Shift or not, is left to the text box, and a composition keeps it, with Ctrl too.
    expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(true)
    expect(fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })).toBe(true)
    expect(fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true, keyCode: 229 })).toBe(true)
    // The repeats of a key held down are taken and run nothing.
    expect(fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true, repeat: true })).toBe(false)
    expect(keep).not.toHaveBeenCalled()

    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(keep).toHaveBeenCalledWith('Call Ada\nPay rent')
    fireEvent.keyDown(field, { key: 'Enter', metaKey: true, shiftKey: true })
    expect(sort).toHaveBeenCalledWith('Call Ada\nPay rent')
    fireEvent.click(primary)
    expect(keep).toHaveBeenCalledTimes(2)
    expect(sort).toHaveBeenCalledTimes(1)
    // The text is the app's: the field does not empty it.
    expect(onValueChange).not.toHaveBeenCalled()
    expect(field.value).toBe(text)

    // Read-only: the text is shown, the commands are off in their place, and the keys run nothing.
    rerender(<LinesComposer {...own} readOnly value="Pay rent" marks={[]} />)
    expect(field.readOnly).toBe(true)
    expect(screen.getAllByRole('button')).toEqual([secondary, primary])
    expect([primary.disabled, secondary.disabled]).toEqual([true, true])
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
    expect(keep).toHaveBeenCalledTimes(2)

    // Without a secondary command its keys run nothing: not the primary in its stead.
    rerender(<LinesComposer {...own} secondary={undefined} tools={<button type="button">Attach</button>} value="Pay rent" marks={[]} />)
    expect(container.querySelector('[data-slot="lines-composer-tools"]')?.textContent).toBe('Attach')
    expect(fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true, shiftKey: true })).toBe(false)
    expect(keep).toHaveBeenCalledTimes(2)
  })
})
