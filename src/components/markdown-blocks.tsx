// The notes and the answers as Markdown blocks: paragraphs, lists, checkboxes (read-only), headings, quotes, rules and
// fenced blocks of code, with the inline marks inside (`InlineMarkdown`). It draws what `parseBlocks` reads
// (`src/internal/markdown.tsx`): React elements only, never HTML, so a `<script>` written in a note stays text.
// Two renderings: `note` (the default), the compact 14px blocks of a message or a note, where a heading is only a bold
// line; and `article`, a page of reading on the scale of `Prose`, where the headings are real (`h1` to `h6`), each
// with the anchor `markdownHeadings` names, so an `OnThisPage` can point into it.
// A table is drawn with quiet lines under its rows and scrolls sideways in a narrow place. `onLink` makes the links
// real anchors that hand their address to the app; without it a link is shown and not followed.
// `plugins` draw a fenced block of their language in place of the code box (a diagram, a formula): see `MarkdownPlugin`.
// One that throws leaves its source in its place, and the rest of the text stays.
// A callout («> [!NOTE]», «> [!WARNING]»…) is a `Note` in the tone of its kind, its title its own words or the kind's
// name, its body the blocks under it; it is a part of the text, so it is never announced as an alert. A quote holds
// blocks too (a list, a quote in a quote). A list holds the lists indented under its items, and starts at its first number.
// An image is drawn lazily, never wider than its place; alone in its paragraph it is a figure, its title the caption.
// Where it is drawn from is the app's when it says (`resolveImage`, for an image it keeps: one uploaded, a file of the
// project), and one that may not be drawn or does not load is its words beside the mark of an image.
// A fenced block («```ts») is a quiet box in the mono face, the language above it and a `CopyButton` beside it, always
// there (nothing is revealed by the pointer): supported languages highlight lazily with Lezer in the toolkit's semantic
// colours (`diff` highlights synchronously), while unknown or unlabeled blocks stay plain text; long lines scroll
// sideways and the box is a Tab stop so the keyboard can scroll it.
import * as React from 'react'
import { Fragment, useEffect, useMemo, useRef } from 'react'
import { cn } from '../lib/utils'
import { FOCUS_RING_INSET } from '../lib/focus'
import { useWords } from '../words'
import { InlineMarkdown, MarkdownImage, MarkdownImageContext, MarkdownLinkContext, headingAnchors, parseBlocks, plainText, soleImage, type MarkdownBlock, type MarkdownCalloutKind, type MarkdownList, type MarkdownPlugin } from '../internal/markdown'
import { highlightDiffLines, syntaxClassFor, useHighlightedLines } from '../internal/code-highlight'
import { isDiffLanguage, resolveCodeLanguage } from '../internal/code-languages'
import { CardBoundary } from './card-boundary'
import { CopyButton } from './copy-button'
import { Note, type NoteTone } from './note'
import { Prose } from './prose'
import { useHangingQuotes } from '../internal/hang'
import { useArrivalChildren, useMotion } from '../internal/motion'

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
  /** Pass false when the author has stopped writing, even if a code fence was left open. */
  streaming?: boolean | undefined
  /** Newly streamed blocks enter smoothly via Motion Primitives while `streaming` is true. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /**
   * Where an image is drawn from: given the address as written («attachments/plan.png», an id the app gave an uploaded
   * file), the address to draw it from (an object URL, its server's address), or nothing to leave the image out (its
   * words are shown instead). Absent, an image is drawn from its address as written. Only the web, `data:image/…`,
   * `blob:` and paths of the same documents are ever drawn.
   */
  resolveImage?: ((src: string) => string | null | undefined) | undefined
  className?: string | undefined
}

/** The tone of `Note` each kind of callout is drawn in: a tip is a success, a caution an error (R2: never the accent). */
const CALLOUT_TONES: Readonly<Record<MarkdownCalloutKind, NoteTone>> = { note: 'info', tip: 'success', important: 'info', warning: 'warning', caution: 'error' }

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

type PluginBlock = Parameters<MarkdownPlugin['render']>[0]

/** A block drawn by a plugin. The plugin runs inside its own part, so an error in it stays in its boundary. */
function PluginDrawing({ plugin, block }: { plugin: MarkdownPlugin; block: PluginBlock }) {
  return plugin.render(block)
}

/** The notes and the answers: paragraphs, lists, checkboxes (read-only), headings, quotes, callouts, images, rules and fenced code; `article` for a page of reading. */
export function MarkdownBlocks({ text, variant = 'note', size = 'md', onLink, plugins, streaming, animated, resolveImage, className }: MarkdownBlocksProps) {
  // A paragraph or a title that opens with a quotation mark hangs it by half its width (internal/hang.ts); the
  // article's own ground (`Prose`) does the same for its blocks.
  const root = useRef<HTMLDivElement | null>(null)
  useHangingQuotes(root)
  const article = variant === 'article'
  const everStreamed = useRef(false)
  if (streaming && !article) everStreamed.current = true
  const wasStreaming = useRef(Boolean(streaming))
  const streamActive = !article && Boolean(streaming || wasStreaming.current)
  useEffect(() => {
    wasStreaming.current = Boolean(streaming)
  }, [streaming])
  const motion = useMotion(everStreamed.current ? animated : false)
  useArrivalChildren(root, motion, 'block', streamActive)
  const allWords = useWords()
  const words = allWords.checklist
  const callouts = allWords.markdown.callouts
  const blocks = parseBlocks(text)
  const anchors = article ? headingAnchors(blocks) : []
  let heads = 0

  const list = (b: MarkdownList, key: string): React.ReactNode => {
    const List = b.kind === 'ul' ? 'ul' : 'ol'
    const checklist = b.items.every((it) => it.check !== undefined)
    return (
      <List
        key={key}
        {...(checklist ? { 'data-check': '' } : {})}
        {...(b.kind === 'ol' && b.start !== undefined ? { start: b.start } : {})}
        className={
          checklist
            ? 'list-none space-y-1 ps-0'
            : article
              ? undefined
              : cn('space-y-1 ps-6', b.kind === 'ul' ? 'list-disc' : 'list-decimal')
        }
      >
        {b.items.map((it, j) => {
          const lines = <Lines lines={it.text.split('\n')} />
          const lists = it.lists?.map((each, at) => list(each, `${key}.${j}.${at}`))
          return (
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
              {it.check !== undefined ? (
                <span className="min-w-0">
                  <span className="sr-only">{it.check ? words.done : words.todo}</span>
                  <span className={cn(it.check && 'text-ink-mute line-through')}>{lines}</span>
                  {lists}
                </span>
              ) : (
                <>
                  {lines}
                  {lists}
                </>
              )}
            </li>
          )
        })}
      </List>
    )
  }

  // The blocks of the text, or of a quote or a callout (`nested`: its headings are bold lines, never anchors of the page).
  const draw = (items: MarkdownBlock[], nested: boolean, prefix: string): React.ReactNode[] => {
    // A plugin's block may hold state (a form, a zoom): its key is its language and its turn among the blocks of that
    // language, so a paragraph that comes before it takes nothing away.
    const drawn = new Map<string, number>()
    return items.map((b, n) => {
      const i = `${prefix}${n}`
      switch (b.kind) {
        case 'p': {
          const image = b.lines.length === 1 ? soleImage(b.lines[0]!) : null
          if (image)
            return (
              <figure key={i} data-slot="md-figure" className={article ? undefined : 'space-y-1'}>
                <MarkdownImage alt={image.alt} src={image.src} title={image.title} block />
                {image.title ? <figcaption className={article ? undefined : 'text-xs text-ink-mute'}>{image.title}</figcaption> : null}
              </figure>
            )
          return (
            <p key={i}>
              <Lines lines={b.lines} />
            </p>
          )
        }
        case 'h': {
          if (!article || nested)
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
            <blockquote key={i} className={article ? undefined : 'space-y-2 border-s-2 border-line ps-3 text-ink-soft'}>
              {draw(parseBlocks(b.lines.join('\n')), true, `${i}.`)}
            </blockquote>
          )
        case 'callout':
          return (
            <Note key={i} data-callout={b.type} tone={CALLOUT_TONES[b.type]} announce={false} title={b.title ? <InlineMarkdown text={b.title} /> : callouts[b.type]}>
              {b.lines.some((line) => line.trim()) ? <div data-slot="md-callout-body" className="flex flex-col gap-2">{draw(parseBlocks(b.lines.join('\n')), true, `${i}.`)}</div> : null}
            </Note>
          )
        case 'code': {
          const lang = b.lang.toLowerCase()
          const plugin = lang ? plugins?.find((each) => each.languages.some((name) => name.toLowerCase() === lang)) : undefined
          if (!plugin) return <MarkdownCodeBlock key={i} lang={b.lang} text={b.text} />
          const turn = drawn.get(lang) ?? 0
          drawn.set(lang, turn + 1)
          const source = <MarkdownCodeBlock lang={b.lang} text={b.text} />
          return (
            <div key={`${prefix}${lang}:${turn}`} data-slot="md-plugin" data-lang={b.lang}>
              <CardBoundary resetKey={b.text} fallback={() => source}>
                <PluginDrawing plugin={plugin} block={{ code: b.text, lang: b.lang, open: b.open, streaming, source }} />
              </CardBoundary>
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
        case 'ol':
          return list(b, i)
      }
    })
  }

  const children = draw(blocks, false, '')
  const body = article ? (
    <Prose
      as="div"
      size={size}
      className={cn(
        'break-words [&_[data-slot=md-table]]:my-4 [&_[data-slot=md-table]_table]:my-0 [&_[data-slot=md-plugin]]:my-4 [&_[data-slot=md-plugin]_[data-slot=md-code]]:my-0',
        // A callout and a quote space their own blocks; an image in a line sits on it (the badges of a README).
        '[&_[data-callout]]:my-4 [&_[data-slot=md-callout-body]>*]:my-0 [&_blockquote>:first-child]:mt-0 [&_blockquote>:last-child]:mb-0 [&_[data-slot=md-image]]:my-0',
        className,
      )}
    >
      {children}
    </Prose>
  ) : (
    <div ref={root} data-slot="markdown" className={cn('space-y-2 text-sm break-words', className)}>
      {children}
    </div>
  )
  const linked = onLink ? <MarkdownLinkContext.Provider value={onLink}>{body}</MarkdownLinkContext.Provider> : body
  return resolveImage ? <MarkdownImageContext.Provider value={resolveImage}>{linked}</MarkdownImageContext.Provider> : linked
}
