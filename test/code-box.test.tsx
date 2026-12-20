// Pure unit contracts for code language resolution, lazy Lezer syntax highlighting, diff-line classification,
// and DOM-range text search (`findTextRanges`).
// UI tests for `CodeBox`, `MarkdownBlocks` and `MarkdownDocument` migrated to
// `test/browser/components/article.spec.ts` and `test/browser/components/code-box.spec.ts`.
import { describe, expect, test } from 'vitest'
import { isDiffLanguage, resolveCodeLanguage } from '../src/code'
import { findTextRanges } from '../src/internal/text-find'
import {
  MAX_HIGHLIGHT_CHARS,
  highlightCodeAsync,
  highlightCodeSync,
  highlightDiffLines,
  syntaxClassFor,
} from '../src/internal/code-highlight'

describe('code language aliases, lazy Lezer highlighter and findTextRanges', () => {
  test('counts changed lines inside hunks even when their text looks like a file header', () => {
    const diff = highlightDiffLines('--- a/n.ts\r\n+++ b/n.ts\r\n@@ -8,2 +12,2 @@ fn\r\n---n\r\n+++n\r\n keep\r\n\\ No newline at end of file\r\n@@ -51,0 +57 @@\r\n+')
    expect([...diff.marks]).toEqual([[3, 'removed'], [4, 'added'], [8, 'added']])
    expect([diff.added, diff.removed]).toEqual([2, 1])
    expect([...diff.numbers]).toEqual([[3, { before: 8 }], [4, { after: 12 }], [5, { before: 9, after: 13 }], [8, { after: 57 }]])
  })

  test('keeps metadata out of the totals across files and zero-length ranges', () => {
    const diff = highlightDiffLines('@@ -1 +0,0 @@\n-rm\n--- /dev/null\n+++ b/add\n@@ -0,0 +1 @@\n+ok')
    expect([diff.added, diff.removed]).toEqual([1, 1])
    expect([...diff.numbers]).toEqual([[1, { before: 1 }], [5, { after: 1 }]])
  })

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

  test('findTextRanges matches across inline emphasis without crossing blocks or screen-reader text', () => {
    const host = document.createElement('div')
    host.innerHTML = '<h1>Guide</h1><p>Key</p><p>Finds <strong>text</strong><span class="sr-only"> hidden</span></p>'
    expect(findTextRanges(host, 'finds text').map((range) => range.toString())).toEqual(['Finds text'])
    expect(findTextRanges(host, 'guidekey')).toEqual([])
    expect(findTextRanges(host, 'hidden')).toEqual([])
  })
})
