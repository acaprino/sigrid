// A field for text with a little form (`RichTextField`, the `./rich-text` entry, on TipTap). Here: what it is for
// screen readers, that its buttons change the text and say when they are on, that the value goes out as HTML and
// comes in from outside, and that what the row of buttons does not offer is not in the field. How it looks and how
// it is typed in are checked in a browser, on the showcase (section «Rich text»).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import { expect, test, vi } from 'vitest'
import { RichTextField } from '../src/rich-text'

// ProseMirror asks where the caret is to keep it in sight; jsdom lays nothing out and has no such answers.
const NO_RECTS = { length: 0, item: () => null, [Symbol.iterator]: function* () {} }
for (const proto of [Range.prototype, Element.prototype] as { getClientRects?: unknown; getBoundingClientRect?: unknown }[]) {
  if (typeof proto.getClientRects !== 'function') Object.defineProperty(proto, 'getClientRects', { value: () => NO_RECTS, configurable: true })
  if (typeof proto.getBoundingClientRect !== 'function') Object.defineProperty(proto, 'getBoundingClientRect', { value: () => new DOMRect(), configurable: true })
}
if (typeof document.elementFromPoint !== 'function') Object.defineProperty(document, 'elementFromPoint', { value: () => null, configurable: true })

/** Every word of the text chosen, as with Ctrl+A. */
function selectAll(box: HTMLElement) {
  act(() => {
    box.focus()
    const range = document.createRange()
    range.selectNodeContents(box)
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    document.dispatchEvent(new Event('selectionchange'))
  })
}

test('a value from outside is not a step of the undo: Ctrl+Z does not bring the draft before it back', async () => {
  const changed = vi.fn()
  let signal: AbortSignal | undefined
  let finish: ((text: string) => void) | undefined
  const suggest = (_text: string, request: AbortSignal) => {
    signal = request
    return new Promise<string>((resolve) => { finish = resolve })
  }
  function Draft() {
    const [value, setValue] = React.useState('<p>Draft A</p>')
    return (
      <>
        <button type="button" onClick={() => setValue('<p>Draft B</p>')}>
          Open B
        </button>
        <RichTextField
          aria-label="Notes"
          suggestReplacement={suggest}
          value={value}
          onChange={(html) => {
            changed(html)
            setValue(html)
          }}
        />
      </>
    )
  }
  render(<Draft />)
  const box = await screen.findByRole('textbox', { name: 'Notes' })
  selectAll(box)
  const review = screen.getByRole('button', { name: 'Review selection' }) as HTMLButtonElement
  await waitFor(() => expect(review.disabled).toBe(false))
  fireEvent.click(review)
  await screen.findByText('Preparing suggestion…')
  fireEvent.click(screen.getByRole('button', { name: 'Open B' }))
  await waitFor(() => expect(box.textContent).toBe('Draft B'))
  expect(signal?.aborted).toBe(true)
  await act(async () => { finish?.('Late edit to A') })
  expect(screen.queryByRole('button', { name: 'Accept' })).toBeNull()
  expect(box.getAttribute('aria-label')).toBe('Notes')
  // Nothing to take back: the button is off, and the key does nothing.
  expect(screen.getByRole('button', { name: 'Undo' }).getAttribute('aria-disabled')).toBe('true')
  fireEvent.keyDown(box, { key: 'z', code: 'KeyZ', ctrlKey: true })
  expect(box.textContent).toBe('Draft B')
  expect(changed).not.toHaveBeenCalled()
})

test('a value of its own that the app hands back late does not take the place of what was written since', async () => {
  // An app that keeps the value somewhere slow: what the field gave comes back as `value` only later.
  let hand: (html: string) => void = () => {}
  const given: string[] = []
  function Slow() {
    const [value, setValue] = React.useState('<p>One</p>')
    hand = setValue
    return <RichTextField aria-label="Notes" value={value} onChange={(html) => given.push(html)} />
  }
  render(<Slow />)
  const box = await screen.findByRole('textbox', { name: 'Notes' })
  selectAll(box)
  fireEvent.click(screen.getByRole('button', { name: 'Bold' }))
  fireEvent.click(screen.getByRole('button', { name: 'Italic' }))
  await waitFor(() => expect(given).toHaveLength(2))
  expect(given[1]).toBe('<p><strong><em>One</em></strong></p>')
  // The first of the two comes back after the second was written: the text stays as it is.
  act(() => hand(given[0]!))
  expect(box.innerHTML).toContain('<em>One</em>')
  act(() => hand(given[1]!))
  expect(box.innerHTML).toContain('<em>One</em>')
  // A value that is not one of its own is from outside, and takes the place of the text.
  act(() => hand('<p>Two</p>'))
  await waitFor(() => expect(box.textContent).toBe('Two'))
  act(() => hand(given[0]!))
  await waitFor(() => expect(box.innerHTML).toBe(given[0]))
  act(() => hand(''))
  await waitFor(() => expect(box.textContent).toBe(''))
})
