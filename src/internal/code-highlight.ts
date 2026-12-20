// Lazy bridge to Lezer syntax highlighting (`code-highlight-impl.ts`) plus synchronous plain/diff helpers and Sigrid
// semantic token classes. Stays free of static `@lezer/*` or `@codemirror/*` imports so `@acaprino/sigrid/components`
// (`MarkdownBlocks`) pays zero bundle cost until a highlighted fenced code block actually mounts (`test/layers.test.ts`).
import * as React from 'react'
import type { CodeLanguageId } from './code-languages'

// shortcut: snippets above 50 000 chars skip Lezer highlighting to keep main-thread renders responsive; move parsing
// to a Web Worker if full-file read-only highlighting is needed.
export const MAX_HIGHLIGHT_CHARS = 50_000

/** Semantic token roles emitted by Sigrid's Lezer highlighter (`code-highlight-impl.ts`) and diff tokenizer. */
export type SyntaxTokenKind =
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'function'
  | 'type'
  | 'property'
  | 'tag'
  | 'meta'
  | 'punctuation'
  | 'strong'
  | 'emphasis'
  | 'link'
  | 'inserted'
  | 'deleted'
  | 'invalid'

export type HighlightedSpan = {
  /** Space-separated `SyntaxTokenKind` names, or `''` for plain text. */
  readonly kind: string
  readonly text: string
}

export type HighlightedLine = readonly HighlightedSpan[]

/** Line diff classification for unified diffs and explicit `addedLines` / `removedLines` marks. */
export type DiffLineKind = 'added' | 'removed'

/**
 * Color token class for each semantic kind (all guaranteed >= 4.5:1 on paper/paper-2/raised in light and dark). The
 * roles a theme can set (`ThemeDef.syntax`) read `--color-syntax-<role>` first and fall back, where it is not set, to
 * the toolkit's token at the element itself, so a scoped theme or a toned region still gives its own colour.
 */
const COLOR_CLASS: Readonly<Record<SyntaxTokenKind, string>> = {
  keyword: 'text-[color:var(--color-syntax-keyword,var(--color-info))]',
  string: 'text-[color:var(--color-syntax-string,var(--color-success))]',
  number: 'text-[color:var(--color-syntax-number,var(--color-warning))]',
  comment: 'text-[color:var(--color-syntax-comment,var(--color-ink-mute))]',
  function: 'text-[color:var(--color-syntax-function,var(--color-accent))]',
  type: 'text-[color:var(--color-syntax-type,var(--color-spot-ink))]',
  property: 'text-[color:var(--color-syntax-property,var(--color-ink-soft))]',
  tag: 'text-[color:var(--color-syntax-tag,var(--color-accent))]',
  meta: 'text-[color:var(--color-syntax-meta,var(--color-warning))]',
  punctuation: 'text-[color:var(--color-syntax-punctuation,var(--color-ink-mute))]',
  strong: 'text-ink',
  emphasis: '',
  link: 'text-info',
  inserted: 'text-success',
  deleted: 'text-destructive',
  invalid: 'text-destructive',
}

/** Non-color text modifiers attached to specific semantic kinds. */
const STYLE_CLASS: Partial<Readonly<Record<SyntaxTokenKind, string>>> = {
  comment: 'italic',
  strong: 'font-semibold',
  emphasis: 'italic',
  link: 'underline underline-offset-2',
}

const resolvedClassCache = new Map<string, string>()

/** Maps a single or space-separated `SyntaxTokenKind` string to Sigrid semantic Tailwind utility classes. */
export function syntaxClassFor(kind: string): string {
  if (!kind) return ''
  const cached = resolvedClassCache.get(kind)
  if (cached !== undefined) return cached
  const parts = kind.split(' ')
  let color = ''
  const styles: string[] = []
  for (const part of parts) {
    if (!Object.prototype.hasOwnProperty.call(COLOR_CLASS, part)) continue
    const token = part as SyntaxTokenKind
    if (COLOR_CLASS[token]) color = COLOR_CLASS[token]
    const style = STYLE_CLASS[token]
    if (style && !styles.includes(style)) styles.push(style)
  }
  const result = color ? (styles.length > 0 ? `${color} ${styles.join(' ')}` : color) : styles.join(' ')
  resolvedClassCache.set(kind, result)
  return result
}

/** Normalizes CRLF/CR line endings to `\n` without dropping intentional blank lines. */
export function normalizeLineEndings(code: string): string {
  return code.replace(/\r\n?/g, '\n')
}

/** Normalizes line endings to `\n` and drops one trailing newline so snippet boxes do not show a phantom blank line. */
export function normalizeCode(code: string): string {
  return normalizeLineEndings(code).replace(/\n$/, '')
}

/** Splits line-ending-normalized code into unstyled single-span lines for immediate first-paint rendering. */
export function plainLines(code: string): readonly HighlightedLine[] {
  return normalizeLineEndings(code)
    .split('\n')
    .map((line) => (line ? [{ kind: '', text: line }] : []))
}

/** Synchronously highlights a unified diff snippet (`+`, `-`, `@@`, file headers) with zero grammar loading. */
export function highlightDiffLines(code: string) {
  const raw = normalizeLineEndings(code).split('\n')
  const lines: HighlightedLine[] = []
  const marks = new Map<number, DiffLineKind>()
  const numbers = new Map<number, { before?: number; after?: number }>()
  let maxLine = 0
  let added = 0
  let removed = 0
  let before = 0
  let after = 0
  let oldEnd = 0
  let newEnd = 0
  for (let i = 0; i < raw.length; i++) {
    const line = raw[i]!
    // Inside a hunk even +++ and --- are source lines. Only a file header outside it is metadata.
    const inHunk = before < oldEnd || after < newEnd
    if (line.startsWith('@@')) {
      const range = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line)
      if (range) {
        before = Number(range[1])
        after = Number(range[3])
        oldEnd = before + Number(range[2] ?? 1)
        newEnd = after + Number(range[4] ?? 1)
        maxLine = Math.max(maxLine, oldEnd - 1, newEnd - 1)
      } else {
        oldEnd = newEnd = 0
      }
      lines.push([{ kind: 'keyword', text: line }])
    } else if (line.startsWith('diff ') || line.startsWith('index ') || (!inHunk && (line.startsWith('+++') || line.startsWith('---')))) {
      oldEnd = newEnd = 0
      lines.push([{ kind: 'comment', text: line }])
    } else if (line.startsWith('+')) {
      added++
      if (inHunk) numbers.set(i, { after: after++ })
      marks.set(i, 'added')
      lines.push([{ kind: 'inserted', text: line }])
    } else if (line.startsWith('-')) {
      removed++
      if (inHunk) numbers.set(i, { before: before++ })
      marks.set(i, 'removed')
      lines.push([{ kind: 'deleted', text: line }])
    } else {
      if (inHunk && line.startsWith(' ')) numbers.set(i, { before: before++, after: after++ })
      lines.push(line ? [{ kind: '', text: line }] : [])
    }
  }
  return { lines, marks, numbers, maxLine, added, removed }
}

declare const process: { env?: { NODE_ENV?: string } } | undefined
const warned = new Set<string>()

function warnDevOnce(key: string, message: string, error: unknown): void {
  try {
    if (process?.env?.NODE_ENV === 'production') return
  } catch {
    // Non-Node environments without `process` still warn in development.
  }
  if (warned.has(key)) return
  warned.add(key)
  console.warn(message, error)
}

type HighlightImpl = typeof import('./code-highlight-impl')
let impl: HighlightImpl | null = null
let loadingImpl: Promise<HighlightImpl | null> | null = null

function loadImpl(): Promise<HighlightImpl | null> {
  if (impl) return Promise.resolve(impl)
  loadingImpl ??= import('./code-highlight-impl').then(
    (mod) => (impl = mod),
    (error) => {
      loadingImpl = null
      warnDevOnce('chunk', 'Sigrid: could not load syntax highlighting chunk; showing plain text.', error)
      return null
    },
  )
  return loadingImpl
}

/** Highlights `code` synchronously if the highlighter chunk and `language` grammar are cached and within size limits. */
export function highlightCodeSync(code: string, language: CodeLanguageId): readonly HighlightedLine[] | null {
  if (!impl || code.length > MAX_HIGHLIGHT_CHARS) return null
  try {
    return impl.highlightSync(normalizeLineEndings(code), language)
  } catch (error) {
    warnDevOnce(`parse:${language}`, `Sigrid: syntax highlighting failed for "${language}"; showing plain text.`, error)
    return null
  }
}

/** Asynchronously loads Lezer + the grammar for `language` and returns tokenized lines, or `null` when capped/unavailable. */
export async function highlightCodeAsync(code: string, language: CodeLanguageId): Promise<readonly HighlightedLine[] | null> {
  if (code.length > MAX_HIGHLIGHT_CHARS) return null
  const mod = await loadImpl()
  if (!mod) return null
  try {
    return await mod.highlightAsync(normalizeLineEndings(code), language)
  } catch (error) {
    warnDevOnce(`lang:${language}`, `Sigrid: syntax highlighting failed for "${language}"; showing plain text.`, error)
    return null
  }
}

type AsyncResult = {
  readonly code: string
  readonly language: CodeLanguageId
  readonly lines: readonly HighlightedLine[]
}

/**
 * Returns syntax-highlighted lines for `code` in `language`, or plain lines immediately until the Lezer grammar
 * finishes loading (or when `code` exceeds `MAX_HIGHLIGHT_CHARS`). Preserves exact line count without trimming trailing
 * blank lines; callers that want one trailing newline dropped pass `normalizeCode(code)`.
 */
export function useHighlightedLines(code: string, language: CodeLanguageId | null): {
  readonly lines: readonly HighlightedLine[]
  readonly highlighted: boolean
} {
  const normalized = normalizeLineEndings(code)
  const overCap = normalized.length > MAX_HIGHLIGHT_CHARS
  const activeLang = overCap ? null : language
  const sync = React.useMemo(() => (activeLang ? highlightCodeSync(normalized, activeLang) : null), [normalized, activeLang])
  const [asyncResult, setAsyncResult] = React.useState<AsyncResult | null>(null)

  React.useEffect(() => {
    if (!activeLang || sync) return
    let live = true
    void highlightCodeAsync(normalized, activeLang).then((lines) => {
      if (live && lines) setAsyncResult({ code: normalized, language: activeLang, lines })
    })
    return () => {
      live = false
    }
  }, [normalized, activeLang, sync])

  const matchedAsync =
    !sync && activeLang && asyncResult && asyncResult.code === normalized && asyncResult.language === activeLang
      ? asyncResult.lines
      : null

  const fallback = React.useMemo(() => plainLines(normalized), [normalized])
  const lines = sync ?? matchedAsync ?? fallback
  return { lines, highlighted: Boolean(sync ?? matchedAsync) }
}
