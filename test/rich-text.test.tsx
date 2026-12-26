// Pure sanitization/Markdown round-trip and mocked host-boundary contracts (print popup, clipboard refusal, storage quota)
// for `./rich-text`. Interactive RichTextField, RichTextEditor & EmailComposer E2E coverage lives in
// `test/browser/components/rich-text.spec.ts`.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import { expect, test, vi } from 'vitest'
import { FormField } from '../src/components'
import {
  RichTextEditor,
  cleanPastedHtml,
  htmlToMarkdown,
  isSafeEditorUrl,
  markdownToHtml,
  normalizeEditorUrl,
  sanitizeEditorHtml,
  type RichTextEditorHandle,
} from '../src/rich-text'

const NO_RECTS = { length: 0, item: () => null, [Symbol.iterator]: function* () {} }
for (const proto of [Range.prototype, Element.prototype] as { getClientRects?: unknown; getBoundingClientRect?: unknown }[]) {
  if (typeof proto.getClientRects !== 'function') Object.defineProperty(proto, 'getClientRects', { value: () => NO_RECTS, configurable: true })
  if (typeof proto.getBoundingClientRect !== 'function') Object.defineProperty(proto, 'getBoundingClientRect', { value: () => new DOMRect(), configurable: true })
}
if (typeof document.elementFromPoint !== 'function') Object.defineProperty(document, 'elementFromPoint', { value: () => null, configurable: true })

test('Markdown keeps inline clipboard fragments together between blocks', () => {
  const html = '<h2>Notes</h2><!--StartFragment--><b>Read</b> <a href="https://example.org">here</a><!--EndFragment--><p>End</p>'
  expect(htmlToMarkdown(html)).toBe('## Notes\n\n**Read** [here](https://example.org)\n\nEnd')
})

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
    // The non-breaking spaces the editors write stay spaces. The same letters typed as text stay text.
    expect(sanitizeEditorHtml('<p>Size&nbsp; 40, typed &amp;nbsp;</p>')).toBe('<p>Size\u00a0 40, typed &amp;nbsp;</p>')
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

test('RichTextEditor writes a run of spaces so that it is still there when the HTML is opened again', async () => {
  const ref = React.createRef<RichTextEditorHandle>()
  const onChange = vi.fn()
  const { rerender } = render(<RichTextEditor key="written" ref={ref} aria-label="Spec" onChange={onChange} />)
  await screen.findByRole('textbox', { name: 'Spec' })
  act(() => ref.current?.insertHTML('<p>Size  40  cm</p><p>a   b</p><p> a</p><p>a <strong> b</strong></p><p>a<br> b</p><p>one two</p><pre><code>a  b</code></pre>'))
  const saved = ref.current!.getHTML()
  // What an app is given (`onChange`) and what it asks for (`getHTML`) are written the same way.
  for (const html of [onChange.mock.lastCall?.[0], saved]) {
    for (const kept of [
      '<p>Size&nbsp; 40&nbsp; cm</p>', '<p>a &nbsp; b</p>', '<p>&nbsp;a</p>', '<p>a <strong>&nbsp;b</strong></p>', '<p>a<br>&nbsp;b</p>',
      '<p>one two</p>', '<pre><code>a  b</code></pre>',
    ]) expect(html).toContain(kept)
  }
  rerender(<RichTextEditor key="reopened" ref={ref} aria-label="Spec" defaultValue={saved} />)
  const box = await screen.findByRole('textbox', { name: 'Spec' })
  expect(box.querySelector('p')?.textContent).toBe('Size\u00a0 40\u00a0 cm')
  expect(ref.current!.getHTML()).toBe(saved)
})

test('RichTextEditor sanitizes print popups even when sanitized={false} and closes on afterprint', async () => {
  const ref = React.createRef<RichTextEditorHandle>()
  render(<RichTextEditor ref={ref} aria-label="Spec" defaultValue="<p>Brief</p>" sanitized={false} />)
  await screen.findByRole('textbox', { name: 'Spec' })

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

test('RichTextEditor protects Cut when clipboard rejects and surfaces autoSave storage quota errors', async () => {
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
          autoSave
          autoSaveKey="sigrid-quota-test"
          autoSaveIntervalMs={10}
        />
      </FormField>,
    )

    const box = await screen.findByRole('textbox', { name: 'Article body' })
    await waitFor(() => expect(box.textContent).toBe('Keep me safe'))

    selectAll(box)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Uppercase' }).getAttribute('aria-disabled')).toBeNull())
    fireEvent.contextMenu(box)
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cut' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Clipboard access was blocked/))
    expect(box.textContent).toBe('Keep me safe')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    // Trigger a document edit so autoSave attempts localStorage.setItem and surfaces the quota failure.
    selectAll(box)
    fireEvent.click(screen.getByRole('button', { name: 'Bold' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBeTruthy())
    expect(screen.queryByText('Draft saved')).toBeNull()
  } finally {
    setItemSpy.mockRestore()
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: originalClipboard })
  }
}, 20_000)
