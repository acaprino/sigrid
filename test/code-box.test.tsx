// Behavior and accessibility tests for `CodeBox` (@acaprino/sigrid/code), `MarkdownBlocks` fenced highlighting, and
// the shared lazy Lezer syntax highlighter (`src/internal/code-highlight.ts` + `src/internal/code-languages.ts`), with
// the tables, the links and the search of a read-only `MarkdownDocument` (@acaprino/sigrid/markdown).
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { ITALIAN_WORDS, WordsProvider } from '../src'
import { CodeBox, isDiffLanguage, resolveCodeLanguage } from '../src/code'
import { MarkdownBlocks } from '../src/components'
import { MarkdownDocument } from '../src/markdown'
import { findTextRanges } from '../src/internal/text-find'
import {
  MAX_HIGHLIGHT_CHARS,
  highlightCodeAsync,
  highlightCodeSync,
  highlightDiffLines,
  syntaxClassFor,
} from '../src/internal/code-highlight'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('code language aliases and lazy Lezer highlighter', () => {
  test('resolves aliases, file paths, diff names, size cap, and caches Lezer grammars for sync re-use', async () => {
    expect(resolveCodeLanguage('ts')?.id).toBe('typescript')
    expect(resolveCodeLanguage('PY')?.id).toBe('python')
    expect(resolveCodeLanguage('src/main.rs')?.id).toBe('rust')
    expect(resolveCodeLanguage('scss')?.id).toBe('css')
    expect(resolveCodeLanguage('unknown-lang')).toBeNull()
    expect(isDiffLanguage('diff')).toBe(true)
    expect(isDiffLanguage('fix.patch')).toBe(true)
    expect(isDiffLanguage('typescript')).toBe(false)

    const diff = highlightDiffLines('@@ -1,2 +1,2 @@\n-old\n+new\n keep')
    expect(diff.marks.get(1)).toBe('removed')
    expect(diff.marks.get(2)).toBe('added')
    expect(diff.marks.has(3)).toBe(false)
    // The theme's own colour of a role where it sets one (`--color-syntax-*`), else the toolkit's.
    expect(syntaxClassFor('keyword')).toBe('text-[color:var(--color-syntax-keyword,var(--color-info))]')
    expect(syntaxClassFor('comment')).toBe('text-[color:var(--color-syntax-comment,var(--color-ink-mute))] italic')
    expect(syntaxClassFor('string invalid')).toBe('text-destructive')

    const lines = await highlightCodeAsync('const count = 42 // ok', 'typescript')
    expect(lines).not.toBeNull()
    const tokens = lines![0]!
    expect(tokens.some((t) => t.kind === 'keyword' && t.text === 'const')).toBe(true)
    expect(tokens.some((t) => t.kind === 'number' && t.text === '42')).toBe(true)
    expect(tokens.some((t) => t.kind === 'comment' && t.text === '// ok')).toBe(true)
    // Once loaded, the grammar highlights synchronously on subsequent calls.
    expect(highlightCodeSync('export const ok = true', 'typescript')).not.toBeNull()

    // Inputs above MAX_HIGHLIGHT_CHARS skip Lezer parsing to protect the main thread.
    const oversized = 'const x = 1\n'.repeat(Math.ceil(MAX_HIGHLIGHT_CHARS / 10))
    expect(highlightCodeSync(oversized, 'typescript')).toBeNull()
    expect(await highlightCodeAsync(oversized, 'typescript')).toBeNull()
  })
})

describe('CodeBox', () => {
  test('highlights code, keeps LTR body, marks sr-only diff labels non-selectable, preserves blank lines and copies raw code', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    const source = "const greeting = 'hello'\n\nconst oldVal = 1\nconst nextVal = 2"
    render(
      <CodeBox
        fileName="src/greet.ts"
        code={source}
        lineNumbers
        startLine={10}
        highlightLines={[10]}
        removedLines={[12]}
        addedLines={[13]}
        wrapToggle
      />,
    )

    expect(screen.getByText('src/greet.ts')).toBeTruthy()
    expect(screen.getByText('TypeScript')).toBeTruthy()

    const body = screen.getByLabelText('src/greet.ts')
    expect(body.getAttribute('dir')).toBe('ltr')
    await waitFor(() => {
      const box = body.closest('[data-slot="code-box"]')
      expect(box?.hasAttribute('data-highlighted')).toBe(true)
    })

    // Screen-reader diff prefixes stay non-selectable so manual drag-copy never copies them.
    const removedSr = screen.getByText('Removed line:')
    const addedSr = screen.getByText('Added line:')
    expect(removedSr.getAttribute('data-selectable')).toBe('false')
    expect(addedSr.getAttribute('data-selectable')).toBe('false')

    // Blank line 11 keeps a newline text node so manual selection preserves blank lines.
    const line10 = body.querySelector('[data-line="10"]')!
    const line11 = body.querySelector('[data-line="11"]')!
    const line12 = body.querySelector('[data-line="12"]')!
    const line13 = body.querySelector('[data-line="13"]')!
    expect(line10.getAttribute('data-line-state')).toBe('highlight')
    expect(line11.querySelector('[data-slot="code-box-text"]')?.textContent).toBe('\n')
    expect(line12.getAttribute('data-line-state')).toBe('removed')
    expect(line13.getAttribute('data-line-state')).toBe('added')
    expect(line10.querySelector('[data-slot="code-box-gutter"]')?.getAttribute('data-selectable')).toBe('false')

    // Wrap toggle updates aria-pressed and data-wrap.
    const wrapBtn = screen.getByRole('button', { name: 'Wrap' })
    expect(wrapBtn.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(wrapBtn)
    expect(wrapBtn.getAttribute('aria-pressed')).toBe('true')
    expect(body.hasAttribute('data-wrap')).toBe(true)

    // CopyButton copies exact source code with zero gutter numbers or diff markers.
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(source))
  })

  test('switches multi-file tabs, respects item.wrap and controlled wrap/activeTab clamping, and localizes into Italian', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    const items = [
      { id: 'ts', label: 'app.ts', fileName: 'app.ts', code: 'export const x = 1', wrap: true },
      { id: 'patch', label: 'fix.diff', language: 'diff', code: '-old()\n+new()' },
    ] as const

    const { rerender } = render(
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <CodeBox wrapToggle items={items} />
      </WordsProvider>,
    )

    const tablist = screen.getByRole('tablist', { name: 'File di codice' })
    expect(within(tablist).getByRole('tab', { name: 'app.ts' }).getAttribute('aria-selected')).toBe('true')
    // Per-tab `item.wrap` applies even when `wrapToggle` is enabled.
    expect(screen.getByRole('button', { name: 'A capo' }).getAttribute('aria-pressed')).toBe('true')

    // Switch to the diff tab: synchronous diff marks apply with Italian screen-reader labels and no duplicate gutter.
    fireEvent.click(within(tablist).getByRole('tab', { name: 'fix.diff' }))
    await waitFor(() => {
      const panel = screen.getByRole('tabpanel')
      expect(within(panel).getByText('Riga rimossa:')).toBeTruthy()
      expect(within(panel).getByText('Riga aggiunta:')).toBeTruthy()
      expect(panel.querySelector('[data-slot="code-box-diff-sign"]')).toBeNull()
    })

    // Copy copies the active tab's content.
    fireEvent.click(screen.getByRole('button', { name: 'Copia' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('-old()\n+new()'))

    // Stale controlled `activeTab` clamps to items[0] so tab selection stays synchronized, and controlled `wrap` obeys parent updates.
    rerender(
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <CodeBox wrapToggle activeTab="removed-id" wrap={false} items={items} />
      </WordsProvider>,
    )
    expect(within(tablist).getByRole('tab', { name: 'app.ts' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('button', { name: 'A capo' }).getAttribute('aria-pressed')).toBe('false')
  })

  test('caps overflowing snippets with maxHeight and toggles Show all / Show less', () => {
    const scrollHeightSpy = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(420)
    const longCode = Array.from({ length: 16 }, (_, i) => `const n${i} = ${i}`).join('\n')

    render(<CodeBox fileName="long.ts" code={longCode} maxHeight={160} />)

    const body = screen.getByLabelText('long.ts')
    expect(body.hasAttribute('data-capped')).toBe(true)

    const toggle = screen.getByRole('button', { name: 'Show all (16 lines)' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(toggle)
    expect(body.hasAttribute('data-capped')).toBe(false)
    expect(screen.getByRole('button', { name: 'Show less' }).getAttribute('aria-expanded')).toBe('true')

    scrollHeightSpy.mockRestore()
  })
})

describe('MarkdownBlocks fenced syntax highlighting, tables, links and document search', () => {
  test('highlights fenced languages, draws tables and followable links, and a MarkdownDocument finds and steps through the text as it is read', async () => {
    const md = [
      '```ts',
      'export const answer = 42',
      '',
      '```',
      '',
      '```diff',
      '-before',
      '+after',
      '```',
      '',
      '```sh',
      'echo hi',
      '```',
    ].join('\n')

    const { container } = render(<MarkdownBlocks text={md} />)
    const blocks = container.querySelectorAll('[data-slot="md-code"]')
    expect(blocks).toHaveLength(3)

    // Every scrollable <pre> is LTR and has an accessible label.
    expect(blocks[0]!.querySelector('pre')?.getAttribute('dir')).toBe('ltr')
    expect(blocks[0]!.querySelector('pre')?.getAttribute('aria-label')).toBe('ts')

    // Diff block highlights synchronously on first paint.
    expect(blocks[1]!.hasAttribute('data-highlighted')).toBe(true)
    expect(blocks[1]!.querySelector('[data-line-state="removed"]')).not.toBeNull()
    expect(blocks[1]!.querySelector('[data-line-state="added"]')).not.toBeNull()

    // TypeScript block highlights via Lezer and preserves its intentional trailing blank line.
    await waitFor(() => expect(blocks[0]!.hasAttribute('data-highlighted')).toBe(true))
    expect(blocks[0]!.querySelector('[data-token="keyword"]')?.textContent).toBe('export')
    expect(blocks[0]!.querySelector('[data-token="number"]')?.textContent).toBe('42')
    expect(blocks[0]!.querySelector('code')?.textContent).toBe('export const answer = 42\n')

    // Unknown language (`sh`) remains crisp plain text without errors.
    expect(blocks[2]!.hasAttribute('data-highlighted')).toBe(false)
    expect(blocks[2]!.textContent).toContain('echo hi')

    // A table: the head, the side of each column, a short row filled, an escaped bar kept; a rule alone is no table.
    const doc = [
      '# Guide',
      '',
      '| **Key** | Does |',
      '| :-- | --: |',
      '| Ctrl F | Finds **text** |',
      '| a \\| b |',
      '',
      '## After | the table',
      '',
      'Not | a table',
      '',
      'See [the web](https://example.com), [a page](./page.md), [the top](#guide) and [bad](javascript:alert(1)) [away](/\\evil.com).',
    ].join('\n')
    const followed: string[] = []
    const table = render(<MarkdownBlocks variant="article" text={doc} onLink={(href) => followed.push(href)} />)
    expect(table.container.querySelectorAll('table')).toHaveLength(1)
    expect([...table.container.querySelectorAll('th')].map((th) => [th.textContent, th.className])).toEqual([['Key', 'text-start'], ['Does', 'text-end']])
    expect([...table.container.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent))).toEqual([['Ctrl F', 'Finds text'], ['a | b', '']])
    expect(table.container.querySelector('[data-slot="md-table"]')?.getAttribute('aria-label')).toBe('Key, Does')
    // Links: anchors that hand their address to the app; another scheme stays text; a modified click is the browser's.
    const links = [...table.container.querySelectorAll('a[data-slot="md-link"]')]
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['https://example.com', './page.md', '#guide'])
    expect(table.container.textContent).toContain('[bad](javascript:alert(1))')
    expect(table.container.textContent).toContain('[away](/\\evil.com)')
    // A heading right after a table ends it, even with a «|» in its words.
    expect(table.container.querySelector('h2')?.textContent).toBe('After | the table')
    fireEvent.click(links[1]!)
    fireEvent.click(links[0]!, { ctrlKey: true })
    expect(followed).toEqual(['./page.md'])
    // Without `onLink` a link is shown, not followed.
    const shown = render(<MarkdownBlocks text="[a page](./page.md)" />)
    expect(shown.container.querySelector('a')).toBeNull()
    expect(shown.container.querySelector('span[data-slot="md-link"]')?.getAttribute('title')).toBe('./page.md')

    // A plugin draws the fence of its language (case ignored) and is handed the source box; other fences stay code.
    const drawn = render(
      <MarkdownBlocks
        text={'```Shout\nhello\n```\n\n```sh\necho hi\n```'}
        plugins={[{ languages: ['shout'], render: ({ code, lang, source }) => <figure data-lang-seen={lang}><b>{code.toUpperCase()}</b>{source}</figure> }]}
      />,
    )
    const plugged = drawn.container.querySelector('[data-slot="md-plugin"]')!
    expect(plugged.getAttribute('data-lang')).toBe('Shout')
    expect(plugged.querySelector('figure')?.getAttribute('data-lang-seen')).toBe('Shout')
    expect(plugged.querySelector('b')?.textContent).toBe('HELLO')
    expect(plugged.querySelector('[data-slot="md-code"] code')?.textContent).toBe('hello')
    expect(drawn.container.querySelectorAll('[data-slot="md-plugin"]')).toHaveLength(1)
    expect(drawn.container.querySelectorAll('[data-slot="md-code"]')).toHaveLength(2)
    drawn.unmount()

    // Callouts drawn as notes (never announced), quotes and list items holding blocks, lists under items and their first
    // number, images drawn from what the app resolves (alone in a paragraph: a figure), never from another scheme.
    const rich = render(
      <MarkdownBlocks
        variant="article"
        resolveImage={(src) => (src.startsWith('upload:') ? `blob:https://app.test/${src.slice(7)}` : src === 'hidden.png' ? null : src)}
        text={[
          '> [!WARNING]',
          '> Back up **first**.',
          '> - one',
          '',
          '> [!tip] Faster',
          '',
          '> [!UNKNOWN]',
          '> stays a quote',
          '',
          '1. Install',
          '   - npm',
          '   - pnpm',
          '     1. lockfile',
          '2. Run',
          '   on a new line',
          '',
          '3. Ship',
          '',
          'Then:',
          '',
          '5. Later',
          '',
          '![Plan](upload:42 "The plan")',
          '',
          'Badge [![build](https://ci.test/b.svg)](https://ci.test), ![x](javascript:alert(1)) and ![gone](hidden.png).',
        ].join('\n')}
      />,
    )
    const callouts = [...rich.container.querySelectorAll('[data-callout]')]
    expect(callouts.map((note) => [note.getAttribute('data-callout'), note.getAttribute('data-tone'), note.getAttribute('role'), note.querySelector('[data-slot="note-title"]')?.textContent])).toEqual([
      ['warning', 'warning', null, 'Warning: Warning'],
      ['tip', 'success', null, 'Success: Faster'],
    ])
    expect(callouts[0]!.querySelector('strong')?.textContent).toBe('first')
    expect(callouts[0]!.querySelector('li')?.textContent).toBe('one')
    expect(rich.container.querySelector('blockquote')?.textContent).toBe('[!UNKNOWN]stays a quote')
    const [steps, later] = [...rich.container.querySelectorAll(':scope ol:not(li ol)')]
    expect([...steps!.querySelectorAll(':scope > li')]).toHaveLength(3)
    expect([...steps!.querySelectorAll(':scope > li:first-child > ul > li')].map((li) => li.firstChild?.textContent)).toEqual(['npm', 'pnpm'])
    expect(steps!.querySelector('ul > li:last-child > ol > li')?.textContent).toBe('lockfile')
    expect(steps!.querySelector(':scope > li:nth-child(2) br')).not.toBeNull()
    expect(later!.getAttribute('start')).toBe('5')
    const figure = rich.container.querySelector('figure[data-slot="md-figure"]')!
    expect([figure.querySelector('img')?.getAttribute('src'), figure.querySelector('img')?.getAttribute('alt'), figure.querySelector('figcaption')?.textContent]).toEqual(['blob:https://app.test/42', 'Plan', 'The plan'])
    expect(rich.container.querySelector('[data-slot="md-link"] img')?.getAttribute('alt')).toBe('build')
    expect([...rich.container.querySelectorAll('[data-slot="md-image-missing"]')].map((chip) => chip.textContent)).toEqual(['Image not shown: x', 'Image not shown: gone'])
    // An image that does not load is its words, not a broken picture.
    fireEvent.error(figure.querySelector('img')!)
    expect(figure.querySelector('[data-slot="md-image-missing"]')?.textContent).toBe('Image not shown: Plan')
    rich.unmount()

    // The finder reads the text as it is read: through a bold word, never across blocks or into words for screen readers.
    const found = findTextRanges(table.container, 'finds text')
    expect(found.map((range) => range.toString())).toEqual(['Finds text'])
    expect(findTextRanges(table.container, 'guidekey')).toEqual([])
    table.unmount()
    shown.unmount()

    // A read-only MarkdownDocument: no views, the search counts, steps round with Enter and Shift+Enter, and says none.
    const text = '# Notes\n\n## First\n\nAlpha and **alpha**.\n\n## Second\n\nalpha again, [a link](#first).'
    const opened: string[] = []
    render(
      <WordsProvider words={ITALIAN_WORDS}>
        <MarkdownDocument aria-label="Appunti" value={text} onLink={(href) => opened.push(href)} />
      </WordsProvider>,
    )
    const view = screen.getByRole('region', { name: 'Appunti' })
    expect(view.getAttribute('data-mode')).toBe('read')
    expect(within(view).queryByRole('button', { name: 'Modifica' })).toBeNull()
    // Two sections: the index is there (folded in a narrow place).
    expect(view.querySelectorAll('[data-slot="reading-index"] a')).toHaveLength(2)
    fireEvent.keyDown(view, { key: 'f', ctrlKey: true })
    const field = await within(view).findByRole('searchbox', { name: 'Cerca nel documento' })
    await waitFor(() => expect(document.activeElement).toBe(field))
    fireEvent.change(field, { target: { value: 'ALPHA' } })
    const count = () => view.querySelector('[data-slot="markdown-document-count"]')?.textContent
    await waitFor(() => expect(count()).toBe('1 di 3'))
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(count()).toBe('2 di 3')
    fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })
    fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })
    expect(count()).toBe('3 di 3')
    fireEvent.click(within(view).getByRole('button', { name: 'Risultato successivo' }))
    expect(count()).toBe('1 di 3')
    fireEvent.change(field, { target: { value: 'omega' } })
    await waitFor(() => expect(count()).toBe('Nessun risultato'))
    expect(within(view).getByRole('button', { name: 'Risultato successivo' }).hasAttribute('disabled') || within(view).getByRole('button', { name: 'Risultato successivo' }).getAttribute('aria-disabled') === 'true').toBe(true)
    // A link to a heading of the document is followed here; any other is the app's.
    fireEvent.click(within(view).getByRole('link', { name: 'a link' }))
    expect(opened).toEqual([])
  })
})
