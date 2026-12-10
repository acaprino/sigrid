// A field for text with a little form (`RichTextField`, the `./rich-text` entry, on TipTap). Here: what it is for
// screen readers, that its buttons change the text and say when they are on, that the value goes out as HTML and
// comes in from outside, and that what the row of buttons does not offer is not in the field. How it looks and how
// it is typed in are checked in a browser, on the showcase (section «Rich text»).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import { expect, test, vi } from 'vitest'
import { FormField } from '../src/components'
import {
  RichTextEditor,
  RichTextField,
  cleanPastedHtml,
  htmlToMarkdown,
  isSafeEditorUrl,
  markdownToHtml,
  normalizeEditorUrl,
  sanitizeEditorHtml,
  type RichTextEditorHandle,
  type RichTextEditorMode,
} from '../src/rich-text'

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

test('RichTextEditor sanitizes HTML (DOM and SSR), blocks protocol-relative URLs, and round-trips GFM Markdown', () => {
  expect(isSafeEditorUrl('//evil.example/x')).toBe(false)
  expect(isSafeEditorUrl('/\\evil.example/x')).toBe(false)
  expect(isSafeEditorUrl('/docs/guide')).toBe(true)
  expect(normalizeEditorUrl('//evil.example/x')).toBeNull()

  const dirty =
    '<p onclick="alert(1)">Hello <script>evil()</script><a href="javascript:alert(1)">bad</a><a href="//evil.example/phish">proto</a> <a href="https://example.com" target="_blank">good</a><img src="//evil.example/a.png" alt="badpic"><img src="https://example.com/a.png" onerror="x()" alt="pic"></p>'
  const safe = sanitizeEditorHtml(dirty)
  expect(safe).not.toContain('<script')
  expect(safe).not.toContain('onclick')
  expect(safe).not.toContain('onerror')
  expect(safe).not.toContain('javascript:')
  expect(safe).not.toContain('//evil.example')
  expect(safe).toContain('rel="noopener noreferrer"')
  expect(safe).toContain('https://example.com/a.png')

  // Verify strict allow-list fallback when DOMParser is absent (Node/SSR/RSC).
  const savedDomParser = globalThis.DOMParser
  try {
    vi.stubGlobal('DOMParser', undefined)
    const ssrDirty =
      '<iframe src="https://evil.example"><form action="/steal"><input></form><a href="&#106;avascript:alert(1)">e1</a><a href="//evil.example">e2</a><a href="https://sigrid.dev" target="_blank">ok</a><img/onerror=alert(1) src="https://sigrid.dev/x.png"><script src="https://evil.example/x.js">'
    const ssrSafe = sanitizeEditorHtml(ssrDirty)
    expect(ssrSafe).not.toContain('<iframe')
    expect(ssrSafe).not.toContain('<form')
    expect(ssrSafe).not.toContain('<input')
    expect(ssrSafe).not.toContain('<script')
    expect(ssrSafe).not.toContain('onerror')
    expect(ssrSafe).not.toContain('javascript')
    expect(ssrSafe).not.toContain('//evil.example')
    expect(ssrSafe).toContain('href="https://sigrid.dev"')
    expect(ssrSafe).toContain('rel="noopener noreferrer"')
  } finally {
    vi.stubGlobal('DOMParser', savedDomParser)
  }

  const cleaned = cleanPastedHtml('<div style="color: red; font-size: 40px"><p style="font-size: 20px">Keep <strong>bold</strong></p></div>')
  expect(cleaned).not.toContain('style=')
  expect(cleaned).toContain('<strong>bold</strong>')

  const md = [
    '# Heading',
    '',
    '**Bold**, *italic*, <u>under</u>, H<sub>2</sub>O, x<sup>2</sup>, and [link](https://example.com).',
    '',
    '- Parent',
    '  - Child',
    '',
    '![Azores](photos/azores.jpg)',
    '*Ridge caption*',
    '',
    '| Name | Role |',
    '| --- | --- |',
    '| Ada | Lead |',
  ].join('\n')
  const html = markdownToHtml(md)
  expect(html).toContain('<h1>Heading</h1>')
  expect(html).toContain('<u>under</u>')
  expect(html).toContain('<sub>2</sub>')
  expect(html).toContain('<sup>2</sup>')
  expect(html).toContain('<ul><li><p>Parent</p><ul><li><p>Child</p></li></ul></li></ul>')
  expect(html).toContain('<figcaption>Ridge caption</figcaption>')
  expect(html).toContain('<table>')
  const roundTrip = htmlToMarkdown(html)
  expect(roundTrip).toContain('# Heading')
  expect(roundTrip).toContain('<u>under</u>')
  expect(roundTrip).toContain('  - Child')
  expect(roundTrip).toContain('*Ridge caption*')
  expect(roundTrip).toContain('| Ada | Lead |')
})

test('RichTextEditor formats text, inserts links and tables, searches, switches source/split/fullscreen, and exposes handle methods', async () => {
  const ref = React.createRef<RichTextEditorHandle>()
  const exported: { format: string; content: string }[] = []
  function Harness() {
    const [val, setVal] = React.useState('<p>alpha beta alpha</p>')
    return (
      <RichTextEditor
        ref={ref}
        aria-label="Document"
        value={val}
        onChange={setVal}
        showCharCount
        onExport={(format, content) => exported.push({ format, content })}
      />
    )
  }
  render(<Harness />)
  const box = await screen.findByRole('textbox', { name: 'Document' })
  await waitFor(() => expect(box.textContent).toBe('alpha beta alpha'))

  // Formatting, case transform, and footer counts
  selectAll(box)
  fireEvent.click(screen.getByRole('button', { name: 'Bold' }))
  fireEvent.click(screen.getByRole('button', { name: 'Strikethrough' }))
  fireEvent.click(screen.getByRole('button', { name: 'Uppercase' }))
  await waitFor(() => expect(ref.current?.getHTML()).toContain('ALPHA BETA ALPHA'))
  expect(ref.current?.getHTML()).toContain('<strong>')
  expect(ref.current?.getHTML()).toContain('<s>')
  expect(screen.getByText('3 words')).toBeTruthy()

  // Toggle expandable secondary toolbar row
  const toggleBtn = screen.getByRole('button', { name: 'Hide extra tools' })
  fireEvent.click(toggleBtn)
  expect(screen.queryByRole('button', { name: 'Source code' })).toBeNull()
  act(() => ref.current?.expandToolbar())
  expect(await screen.findByRole('button', { name: 'Source code' })).toBeTruthy()

  // Find and replace bar
  fireEvent.click(screen.getByRole('button', { name: 'Find and replace' }))
  const findInput = await screen.findByPlaceholderText('Find in document…')
  fireEvent.change(findInput, { target: { value: 'alpha' } })
  await waitFor(() => expect(screen.getByText('1 of 2')).toBeTruthy())
  fireEvent.click(screen.getByRole('button', { name: 'Toggle replace' }))
  fireEvent.change(screen.getByPlaceholderText('Replace with…'), { target: { value: 'omega' } })
  fireEvent.click(screen.getByRole('button', { name: 'Replace all' }))
  await waitFor(() => expect(ref.current?.getText()).toContain('omega BETA omega'))
  fireEvent.click(screen.getByRole('button', { name: 'Close search' }))

  // Hyperlink dialog rejects unsafe URL and inserts valid link
  fireEvent.click(screen.getByRole('button', { name: 'Hyperlink' }))
  const urlInput = await screen.findByPlaceholderText('https://example.com')
  fireEvent.change(urlInput, { target: { value: 'javascript:alert(1)' } })
  fireEvent.click(screen.getByRole('button', { name: 'Insert' }))
  expect(await screen.findByText(/Enter a valid web/)).toBeTruthy()
  fireEvent.change(urlInput, { target: { value: 'https://sigrid.dev' } })
  fireEvent.change(screen.getByPlaceholderText('Link text'), { target: { value: 'Sigrid' } })
  fireEvent.click(screen.getByRole('button', { name: 'Insert' }))
  await waitFor(() => expect(ref.current?.getHTML()).toContain('href="https://sigrid.dev"'))

  // Insert table via grid popover
  fireEvent.click(screen.getByRole('button', { name: 'Table' }))
  fireEvent.click(await screen.findByRole('button', { name: '2 × 2 table' }))
  await waitFor(() => expect(ref.current?.getHTML()).toContain('<table'))

  // Source code mode disables formatting tools while keeping Source/Split/Fullscreen enabled
  fireEvent.click(screen.getByRole('button', { name: 'Source code' }))
  const sourceArea = await screen.findByRole('textbox', { name: 'HTML source' })
  expect((sourceArea as HTMLTextAreaElement).value).toContain('<table')
  expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('aria-disabled')).toBe('true')
  expect(screen.getByRole('button', { name: 'Split editor' }).getAttribute('aria-disabled')).toBeNull()

  // Split mode renders both visual and source panes side-by-side
  fireEvent.click(screen.getByRole('button', { name: 'Split editor' }))
  expect(screen.getByRole('textbox', { name: 'Document' })).toBeTruthy()
  expect(screen.getByRole('textbox', { name: 'HTML source' })).toBeTruthy()

  // Fullscreen toggle and Escape exit
  fireEvent.click(screen.getByRole('button', { name: 'Full screen' }))
  expect(screen.getByRole('button', { name: 'Exit full screen' })).toBeTruthy()
  fireEvent.keyDown(box, { key: 'Escape' })
  expect(screen.getByRole('button', { name: 'Full screen' })).toBeTruthy()

  // Markdown export handle
  expect(ref.current?.exportData('markdown')).toContain('omega')
  expect(exported).toHaveLength(0)
}, 20_000)

test('RichTextEditor syncs live TableView DOM attributes, preserves document across controlled editMode switches, and sanitizes print popups', async () => {
  const ref = React.createRef<RichTextEditorHandle>()
  const initialHtml =
    '<h2>Product brief</h2><table data-alt-rows="" data-dashed="" data-resizable="false"><tbody><tr><th><p>Col</p></th></tr><tr><td><p>Val</p></td></tr></tbody></table>'

  function ControlledModeSwitch() {
    const [doc, setDoc] = React.useState(initialHtml)
    const [mode, setMode] = React.useState<RichTextEditorMode>('html')
    return (
      <>
        <button type="button" onClick={() => setMode((m) => (m === 'html' ? 'markdown' : 'html'))}>
          Switch mode
        </button>
        <output aria-label="Serialized">{doc}</output>
        <RichTextEditor ref={ref} aria-label="Spec" value={doc} onChange={setDoc} editMode={mode} sanitized={false} />
      </>
    )
  }

  render(<ControlledModeSwitch />)
  await screen.findByRole('textbox', { name: 'Spec' })
  const table = await screen.findByRole('table')
  expect(table.hasAttribute('data-alt-rows')).toBe(true)
  expect(table.hasAttribute('data-dashed')).toBe(true)
  expect(table.getAttribute('data-resizable')).toBe('false')

  // Switching HTML -> Markdown on a controlled editor preserves headings/tables instead of escaping HTML tags.
  fireEvent.click(screen.getByRole('button', { name: 'Switch mode' }))
  await waitFor(() => expect(screen.getByLabelText('Serialized').textContent).toContain('## Product brief'))
  expect(screen.getByRole('heading', { level: 2, name: 'Product brief' })).toBeTruthy()
  expect(screen.getByLabelText('Serialized').textContent).not.toContain('<h2>')

  // Print popup severs opener, enforces sanitization even when sanitized={false}, and closes on afterprint.
  let written = ''
  let afterPrintHandler: (() => void) | undefined
  const fakePopup = {
    opener: window as Window | null,
    document: {
      open: vi.fn(),
      write: (chunk: string) => {
        written += chunk
      },
      close: vi.fn(),
    },
    addEventListener: (type: string, cb: () => void) => {
      if (type === 'afterprint') afterPrintHandler = cb
    },
    focus: vi.fn(),
    print: vi.fn(),
    close: vi.fn(),
  }
  const openSpy = vi.spyOn(window, 'open').mockReturnValue(fakePopup as unknown as Window)
  try {
    act(() => ref.current?.insertHTML('<img src="x" onerror="alert(1)">'))
    act(() => ref.current?.print())
    expect(fakePopup.opener).toBeNull()
    expect(written).toContain('Content-Security-Policy')
    expect(written).not.toContain('onerror')
    expect(fakePopup.print).toHaveBeenCalledTimes(1)
    afterPrintHandler?.()
    expect(fakePopup.close).toHaveBeenCalledTimes(1)
  } finally {
    openSpy.mockRestore()
  }
})

test('RichTextEditor wires FormField aria-labelledby, protects Cut when clipboard fails, validates dimensions, inserts inline images, and surfaces autoSave quota errors', async () => {
  const originalClipboard = navigator.clipboard
  const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Quota exceeded', 'QuotaExceededError')
  })
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError')),
      readText: vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError')),
    },
  })

  try {
    render(
      <FormField label="Article body">
        <RichTextEditor
          defaultValue="<p>Keep me safe</p>"
          pasteFormat="prompt"
          autoSave
          autoSaveKey="sigrid-quota-test"
          autoSaveIntervalMs={10}
        />
      </FormField>,
    )

    // Resolved via FormField label -> aria-labelledby without explicit aria-label prop
    const box = await screen.findByRole('textbox', { name: 'Article body' })
    await waitFor(() => expect(box.textContent).toBe('Keep me safe'))

    // Context menu Cut must NOT delete selected text when clipboard write rejects
    selectAll(box)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Uppercase' }).getAttribute('aria-disabled')).toBeNull())
    fireEvent.contextMenu(box)
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cut' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Clipboard access was blocked/))
    expect(box.textContent).toBe('Keep me safe')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    // PasteFormatBanner prompt cleans inline styles while keeping semantic tags
    fireEvent.paste(box, {
      clipboardData: {
        getData: (type: string) =>
          type === 'text/html' ? '<p style="color: red"> and <strong>clean</strong></p>' : ' and clean',
      },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Clean format' }))
    await waitFor(() => expect(box.innerHTML).toContain('<strong>clean</strong>'))
    expect(box.innerHTML).not.toContain('color: red')

    // AutoSave quota error surfaces failure status instead of stale "Draft saved"
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBeTruthy())
    expect(screen.queryByText('Draft saved')).toBeNull()

    // ImageDialog validates unsupported CSS units and inserts inline images inside paragraphs
    fireEvent.click(screen.getByRole('button', { name: 'Image' }))
    fireEvent.change(await screen.findByPlaceholderText('https://example.com/image.png'), {
      target: { value: 'https://example.com/badge.png' },
    })
    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '50vw' } })
    fireEvent.click(screen.getByRole('button', { name: 'Insert' }))
    expect(await screen.findByText(/Use a valid size/)).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '24px' } })
    fireEvent.change(screen.getByLabelText('Alternative text'), { target: { value: 'Inline badge' } })
    const displaySelect = screen.getByRole('combobox', { name: 'Display' })
    fireEvent.click(displaySelect)
    fireEvent.click(await screen.findByRole('option', { name: 'Inline' }))
    await waitFor(() => expect(displaySelect.textContent).toContain('Inline'))
    fireEvent.click(screen.getByRole('button', { name: 'Insert' }))

    const insertedImg = await screen.findByRole('img', { name: 'Inline badge' })
    expect(insertedImg.closest('p')).not.toBeNull()
  } finally {
    setItemSpy.mockRestore()
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: originalClipboard })
  }
}, 20_000)
