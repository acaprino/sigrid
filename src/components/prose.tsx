// The reading ground of a long text: an article, a wiki page, help, notes kept as pages. Inside it plain written
// elements (headings, paragraphs, lists, quotes, tables, figures, rules) take the reading scale of DESIGN.md
// (Typography): a 16px body with a reading line, the headings of `Heading`'s sizes in the flow with the room of their
// level, and every colour from the tokens. It is the one place an app writes bare elements: only the written kinds,
// never a control (a control sits outside it, or the text is a `MarkdownBlocks variant="article"`). It sets no width:
// a column of reading is its place's (`Column width="prose"`, `ReadingLayout`, or a pane). A paragraph or a title that
// opens with a quotation mark hangs it into the margin by half its width, so the edge of the text reads straight
// (internal/hang.ts). Two sizes: `md` (the default) for a note, a message, a page of help inside an app; `lg` for a page
// read whole under an `ArticleHeader` (an article, a page of a wiki): an 18px body, the headings one step up (30, 24,
// 20, 18) with more room above them, since a long text is found again by its headings. What stands apart in the flow
// is a part of its own, placed between the written elements: a `PullQuote`, a `TextColumns`, a `Note`, `Footnotes`.
import * as React from 'react'
import { cn } from '../lib/utils'
import { useHangingQuotes } from '../internal/hang'
import { watchHeading } from '../internal/typography'

// The body and the headings of each size. The headings: the titles' face, more room above than below; h5 and h6 are
// the small label of a group. An anchor lands just clear of the edge.
const SIZE = {
  // 16px on a reading line; the sizes of `Heading` (24/20/18/16).
  md: [
    'text-base leading-reading text-ink',
    '[&_h1]:text-2xl [&_h1]:mt-10 [&_h1]:mb-4',
    '[&_h2]:text-xl [&_h2]:mt-10 [&_h2]:mb-3',
    '[&_h3]:text-lg [&_h3]:mt-8 [&_h3]:mb-2',
    '[&_h4]:text-base [&_h4]:mt-6 [&_h4]:mb-2',
  ],
  // 18px on the same line; the headings one step up (30/24/20/18), further from what came before.
  lg: [
    'text-lg leading-7 text-ink',
    '[&_h1]:text-3xl [&_h1]:mt-16 [&_h1]:mb-4',
    '[&_h2]:text-2xl [&_h2]:mt-12 [&_h2]:mb-3',
    '[&_h3]:text-xl [&_h3]:mt-10 [&_h3]:mb-2',
    '[&_h4]:text-lg [&_h4]:mt-8 [&_h4]:mb-2',
  ],
} as const

const PROSE = [
  // The first and last block keep the edge.
  '[&>:first-child]:mt-0 [&>:last-child]:mb-0',
  '[&_:is(h1,h2,h3,h4,h5,h6)]:font-heading [&_:is(h1,h2,h3,h4,h5,h6)]:text-ink [&_:is(h1,h2,h3,h4,h5,h6)]:scroll-mt-4',
  '[&_:is(h1,h2,h3,h4)]:text-balance',
  '[&_:is(h5,h6)]:text-2xs [&_:is(h5,h6)]:font-medium [&_:is(h5,h6)]:text-ink-mute [&_:is(h5,h6)]:mt-6 [&_:is(h5,h6)]:mb-2',
  // The blocks of the flow: zero top margin right after a heading so the heading's bottom spacing holds (Tip 15).
  '[&_p]:my-4 [&_p]:text-pretty [&_:is(h1,h2,h3,h4,h5,h6)+p]:mt-0',
  // A checklist of `MarkdownBlocks` (`data-check`) keeps its own boxes and edge.
  '[&_:is(ul,ol)]:my-4 [&_:is(ul,ol):not([data-check])]:ps-6 [&_ul:not([data-check])]:list-disc [&_ol]:list-decimal [&_li]:my-1 [&_li>:is(ul,ol)]:my-1',
  '[&_blockquote]:my-4 [&_blockquote]:border-s-2 [&_blockquote]:border-line [&_blockquote]:ps-4 [&_blockquote]:text-ink-soft',
  '[&_hr]:my-8 [&_hr]:border-line',
  // Code: inline in the note face on the raised paper; a block a quiet box that scrolls sideways.
  '[&_code]:rounded-sm [&_code]:bg-paper-2 [&_code]:px-1 [&_code]:font-mono [&_code]:text-sm',
  // The code box of `MarkdownBlocks` (`md-code`) keeps its own frame; a bare `pre` gets the same quiet box.
  '[&_pre:not([data-slot=md-code]_pre)]:my-4 [&_pre:not([data-slot=md-code]_pre)]:rounded-md [&_pre:not([data-slot=md-code]_pre)]:bg-paper-2 [&_pre:not([data-slot=md-code]_pre)]:p-3',
  '[&_pre]:overflow-x-auto [&_pre]:overscroll-x-contain [&_pre]:font-mono [&_pre]:text-xs [&_pre]:leading-relaxed',
  '[&_[data-slot=md-code]]:my-4',
  '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-xs',
  // A table in the flow: quiet lines under the rows, the heads at the start in the medium weight.
  '[&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm',
  '[&_:is(th,td)]:border-b [&_:is(th,td)]:border-line [&_:is(th,td)]:py-2 [&_:is(th,td)]:pe-4 [&_:is(th,td)]:text-start [&_:is(th,td)]:align-top',
  '[&_th]:font-medium',
  // A picture and its words.
  '[&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-md [&_img]:outline-1 [&_img]:-outline-offset-1 [&_img]:outline-(--image-outline)',
  '[&_figure]:my-6 [&_figure>img]:my-0 [&_figcaption]:mt-2 [&_figcaption]:text-xs [&_figcaption]:text-ink-mute',
  // Links and marks: a link is underlined in the muted ink, whole under the pointer; never the accent (R2).
  '[&_a]:underline [&_a]:decoration-ink-mute [&_a]:underline-offset-2 [&_a]:hover:decoration-ink [&_a]:active:text-ink-soft',
  '[&_:is(strong,b)]:font-semibold',
].join(' ')

export type ProseProps = {
  /** The element: a neutral block (the default), an `article` (a whole page of reading) or a `section`. */
  as?: 'div' | 'article' | 'section' | undefined
  /** The scale: `md` (the default) a 16px body for a note or a page inside an app; `lg` an 18px body with larger headings, for a page read whole. */
  size?: 'md' | 'lg' | undefined
  /** The written elements: headings, paragraphs, lists, quotes, tables, figures, rules; or a `MarkdownBlocks variant="article"`. */
  children?: React.ReactNode
  className?: string | undefined
}

/** The reading ground of a long text: plain written elements inside take the reading scale, from the tokens. */
export function Prose({ as = 'div', size = 'md', children, className }: ProseProps) {
  const Tag = as
  const ref = React.useRef<HTMLElement | null>(null)
  useHangingQuotes(ref)
  // A new children array can describe the same headings. Keep their measured
  // leading across renders to avoid a frame of tight lines on every update.
  const tracked = React.useRef<Map<HTMLElement, () => void> | null>(null)
  React.useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const titles = root.querySelectorAll<HTMLHeadingElement>('h1, h2, h3, h4, h5, h6')
    if (!titles.length && !tracked.current) return
    const active = tracked.current ??= new Map()
    for (const [node, stop] of active) {
      if (root.contains(node)) continue
      stop()
      active.delete(node)
    }
    for (const node of titles) {
      if (active.has(node)) continue
      const stop = watchHeading(node)
      if (stop) active.set(node, stop)
    }
  }, [as, children])
  React.useLayoutEffect(() => () => {
    tracked.current?.forEach(stop => stop())
    tracked.current = null
  }, [])
  return (
    <Tag ref={ref as React.Ref<HTMLDivElement>} data-slot="prose" data-size={size} className={cn(SIZE[size], PROSE, className)}>
      {children}
    </Tag>
  )
}
