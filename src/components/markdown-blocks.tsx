// The notes and the answers as Markdown blocks: paragraphs, lists, checkboxes (read-only), headings, quotes, rules and
// fenced blocks of code, with the inline marks inside (`InlineMarkdown`). It draws what `parseBlocks` reads
// (`src/internal/markdown.tsx`): React elements only, never HTML, so a `<script>` written in a note stays text.
// Two renderings: `note` (the default), the compact 14px blocks of a message or a note, where a heading is only a bold
// line; and `article`, a page of reading on the scale of `Prose`, where the headings are real (`h1` to `h6`), each
// with the anchor `markdownHeadings` names, so an `OnThisPage` can point into it.
// A table is drawn with quiet lines under its rows and scrolls sideways in a narrow place. `onLink` makes the links
// real anchors that hand their address to the app; without it a link is shown and not followed.
// `plugins` draw a fenced block of their language in place of the code box (a diagram, a formula): see `MarkdownPlugin`.
// A fenced block («```ts») is a quiet box in the mono face, the language above it and a `CopyButton` beside it, always
// there (nothing is revealed by the pointer): supported languages highlight lazily with Lezer in the toolkit's semantic
// colours (`diff` highlights synchronously), while unknown or unlabeled blocks stay plain text; long lines scroll
// sideways and the box is a Tab stop so the keyboard can scroll it.
import { Fragment, useMemo, useRef } from 'react'
import { cn } from '../lib/utils'
import { FOCUS_RING_INSET } from '../lib/focus'
import { useWords } from '../words'
import { InlineMarkdown, MarkdownLinkContext, headingAnchors, parseBlocks, plainText, type MarkdownPlugin } from '../internal/markdown'
import { highlightDiffLines, syntaxClassFor, useHighlightedLines } from '../internal/code-highlight'
import { isDiffLanguage, resolveCodeLanguage } from '../internal/code-languages'
import { CopyButton } from './copy-button'
import { Prose } from './prose'
import { useHangingQuotes } from '../internal/hang'

export type MarkdownBlocksProps = {
  /** The Markdown source. */
  text: string
  /** `note` (the default): the compact blocks of a message or a note. `article`: a page of reading on the scale of `Prose`, the headings real and anchored. */
  variant?: 'note' | 'article' | undefined
  /** With `article`, the size of the `Prose` it is drawn on: `md` (the default) or `lg`, for a page read whole. */
  size?: 'md' | 'lg' | undefined
  /**
   * Follows a link: the app's, given the address as written (`https://…`, `mailto:…`, `#anchor`, `./page.md`). With
   * it the links are anchors in the Tab order; absent, a link is shown underlined with its address as a hint.
   */
  onLink?: ((href: string) => void) | undefined
  /** What draws a fenced block of its language in place of the code box (`mermaidPlugin` from `@acaprino/sigrid/mermaid`, or the app's own). A constant: the same list at every render. */
  plugins?: readonly MarkdownPlugin[] | undefined
  className?: string | undefined
}

const CELL_SIDE = { start: 'text-start', center: 'text-center', end: 'text-end' } as const

/** Lines broken as written, with the inline marks inside. */
function Lines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((l, j) => (
        <Fragment key={j}>
          {j > 0 ? <br /> : null}
          <InlineMarkdown text={l} />
        </Fragment>
      ))}
    </>
  )
}

/** Fenced code block inside `MarkdownBlocks`: lazy Lezer highlighting (or sync unified diff) with `CopyButton`. */
function MarkdownCodeBlock({ lang, text }: { lang: string; text: string }) {
  const codeWords = useWords().code
  const diffMode = isDiffLanguage(lang)
  const spec = diffMode ? null : resolveCodeLanguage(lang)
  const diff = useMemo(() => (diffMode ? highlightDiffLines(text) : null), [diffMode, text])
  const { lines, highlighted } = useHighlightedLines(text, spec?.id ?? null)

  return (
    <div
      data-slot="md-code"
      {...(lang ? { 'data-lang': lang } : {})}
      data-highlighted={highlighted || diffMode ? '' : undefined}
      className="rounded-md bg-paper-2"
    >
      <div className="flex min-h-(--control-sm) items-center justify-between gap-2 ps-3 pe-1 pt-1">
        <span data-slot="md-code-lang" className="min-w-0 truncate font-mono text-xs text-ink-mute">
          {lang}
        </span>
        <CopyButton value={text} size="icon-xs" />
      </div>
      <pre
        dir="ltr"
        tabIndex={0}
        aria-label={lang || codeWords.label}
        className={cn(
          'overflow-x-auto overscroll-x-contain pt-1 pb-3 font-mono text-xs leading-5 text-ink',
          diff ? 'px-0' : 'px-3',
          FOCUS_RING_INSET,
        )}
      >
        {diff ? (
          <code className="block w-max min-w-full">
            {diff.lines.map((spans, idx) => {
              const mark = diff.marks.get(idx)
              return (
                <span
                  key={idx}
                  data-line-state={mark}
                  className={cn(
                    'block min-h-5 border-s-2 px-3 whitespace-pre',
                    mark === 'added'
                      ? 'border-success bg-success-soft'
                      : mark === 'removed'
                        ? 'border-destructive bg-destructive-soft'
                        : 'border-transparent',
                  )}
                >
                  {spans.length > 0
                    ? spans.map((span, spanIdx) => {
                        const cls = syntaxClassFor(span.kind)
                        return cls ? (
                          <span key={spanIdx} data-token={span.kind} className={cls}>
                            {span.text}
                          </span>
                        ) : (
                          <Fragment key={spanIdx}>{span.text}</Fragment>
                        )
                      })
                    : '\n'}
                </span>
              )
            })}
          </code>
        ) : highlighted ? (
          <code>
            {lines.map((spans, idx) => (
              <Fragment key={idx}>
                {idx > 0 ? '\n' : null}
                {spans.map((span, spanIdx) => {
                  const cls = syntaxClassFor(span.kind)
                  return cls ? (
                    <span key={spanIdx} data-token={span.kind} className={cls}>
                      {span.text}
                    </span>
                  ) : (
                    <Fragment key={spanIdx}>{span.text}</Fragment>
                  )
                })}
              </Fragment>
            ))}
          </code>
        ) : (
          <code>{text}</code>
        )}
      </pre>
    </div>
  )
}

/** The notes and the answers: paragraphs, lists, checkboxes (read-only), headings, quotes, rules and fenced code; `article` for a page of reading. */
export function MarkdownBlocks({ text, variant = 'note', size = 'md', onLink, plugins, className }: MarkdownBlocksProps) {
  // A paragraph or a title that opens with a quotation mark hangs it by half its width (internal/hang.ts); the
  // article's own ground (`Prose`) does the same for its blocks.
  const root = useRef<HTMLDivElement | null>(null)
  useHangingQuotes(root)
  const words = useWords().checklist
  const article = variant === 'article'
  const blocks = parseBlocks(text)
  const anchors = article ? headingAnchors(blocks) : []
  let heads = 0
  const children = blocks.map((b, i) => {
    switch (b.kind) {
      case 'p':
        return (
          <p key={i}>
            <Lines lines={b.lines} />
          </p>
        )
      case 'h': {
        if (!article)
          return (
            <p key={i} className="font-semibold">
              <InlineMarkdown text={b.text} />
            </p>
          )
        const Tag = `h${b.level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
        return (
          <Tag key={i} id={anchors[heads++]!}>
            <InlineMarkdown text={b.text} />
          </Tag>
        )
      }
      case 'hr':
        return <hr key={i} className={article ? undefined : 'border-line'} />
      case 'quote':
        return (
          <blockquote key={i} className={article ? undefined : 'border-s-2 border-line ps-3 text-ink-soft'}>
            <Lines lines={b.lines} />
          </blockquote>
        )
      case 'code': {
        const lang = b.lang.toLowerCase()
        const plugin = lang ? plugins?.find((each) => each.languages.some((name) => name.toLowerCase() === lang)) : undefined
        if (!plugin) return <MarkdownCodeBlock key={i} lang={b.lang} text={b.text} />
        return (
          <div key={i} data-slot="md-plugin" data-lang={b.lang}>
            {plugin.render({ code: b.text, lang: b.lang, source: <MarkdownCodeBlock lang={b.lang} text={b.text} /> })}
          </div>
        )
      }
      case 'table': {
        // The cells: the article's are `Prose`'s; a note's are drawn here, on its smaller scale.
        const cell = (at: number) => cn(!article && 'border-b border-line py-1 pe-3 align-top', CELL_SIDE[b.align[at] ?? 'start'])
        return (
          <div key={i} data-slot="md-table" role="group" tabIndex={0} aria-label={b.head.map(plainText).join(', ')} className={cn('overflow-x-auto overscroll-x-contain rounded-sm', FOCUS_RING_INSET)}>
            <table className={article ? undefined : 'w-full border-collapse'}>
              <thead>
                <tr>
                  {b.head.map((text, at) => (
                    <th key={at} scope="col" className={cn(!article && 'font-medium', cell(at))}>
                      <InlineMarkdown text={text} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((text, at) => (
                      <td key={at} className={cell(at)}>
                        <InlineMarkdown text={text} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
      case 'ul':
      case 'ol': {
        const List = b.kind === 'ul' ? 'ul' : 'ol'
        const checklist = b.items.every((it) => it.check !== undefined)
        return (
          <List
            key={i}
            {...(checklist ? { 'data-check': '' } : {})}
            className={
              checklist
                ? 'list-none space-y-1 ps-0'
                : article
                  ? undefined
                  : cn('space-y-1 ps-6', b.kind === 'ul' ? 'list-disc' : 'list-decimal')
            }
          >
            {b.items.map((it, j) => (
              <li key={j} className={cn(it.check !== undefined && 'flex items-start gap-2')}>
                {it.check !== undefined ? (
                  // The box of a checklist item: as the toolkit's Checkbox, the ink when done (R2: not the accent),
                  // l1 corners, a 12px stroked mark.
                  <span aria-hidden="true" className={cn('mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-sm border border-control-edge', it.check && 'border-accent-mark bg-accent-mark text-accent-mark-foreground')}>
                    {it.check ? (
                      <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" focusable="false">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    ) : null}
                  </span>
                ) : null}
                {it.check !== undefined ? <span className="sr-only">{it.check ? words.done : words.todo}</span> : null}
                <span className={cn(it.check && 'text-ink-mute line-through')}>
                  <InlineMarkdown text={it.text} />
                </span>
              </li>
            ))}
          </List>
        )
      }
    }
  })
  const body = article ? (
    <Prose as="div" size={size} className={cn('break-words [&_[data-slot=md-table]]:my-4 [&_[data-slot=md-table]_table]:my-0 [&_[data-slot=md-plugin]]:my-4 [&_[data-slot=md-plugin]_[data-slot=md-code]]:my-0', className)}>
      {children}
    </Prose>
  ) : (
    <div ref={root} data-slot="markdown" className={cn('space-y-2 text-sm break-words', className)}>
      {children}
    </div>
  )
  return onLink ? <MarkdownLinkContext.Provider value={onLink}>{body}</MarkdownLinkContext.Provider> : body
}
