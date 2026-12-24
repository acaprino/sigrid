// The parts of a page that is read whole, around its text: an article, a page of a wiki, of help, of a handbook. The
// text itself is a `Prose size="lg"` (or a `MarkdownBlocks variant="article" size="lg"`); these are what stands at its
// head, apart in its flow, and at its foot, each with one look in every app:
// - `ArticleHeader`: the head of the page. A small word over the name (the section of the wiki, the kind of page), the
//   name on the reading scale (40px with room, 30px in a narrow place), a lead in larger soft text that says what the
//   page is about, and one quiet line of facts (who wrote it, when it changed). The name is the page's `h1`.
// - `PullQuote`: a sentence of the text said again, larger, with a slim accent line at its start (R2: where to look),
//   and who said it. One on a screen at most: two compete.
// - `TextColumns`: text that is consulted, not read from end to end (a glossary, the terms of a setting, release
//   notes), in two columns of a short measure where its place is wide enough, and in one on a phone.
// - `Footnotes` and `FootnoteRef`: the notes of a page, numbered at its foot, and the mark of each in the text. The mark
//   leads to the note and the note back to the mark, as plain anchors.
// - `Infobox`: the facts of the thing the page is about (a `DescriptionList`), on a raised surface beside the text.
// - `PageTurn`: the page before and the page after, at the foot: two links, each with the name of where it leads.
// A callout in the flow is a `Note`; the index of the page is an `OnThisPage`; the frame that puts them side by side
// is `ReadingLayout` (`@acaprino/sigrid/layout`). None holds a control of its own beyond links: the actions on a page
// (edit, history, share) are the toolbar's.
import * as React from 'react'
import { Icon } from '../icons'
import { FOCUS_RING } from '../lib/focus'
import { useMergedRef } from '../lib/refs'
import { watchHeading } from '../internal/typography'
import { cn } from '../lib/utils'
import { FOCUS_TARGET } from '../internal/focus-target'
import { Card } from '../primitives/card'
import { useWords } from '../words'
import { DescriptionList, type DescriptionItem } from './description-list'

export type ArticleHeaderProps = {
  /** The small word over the name: the section the page belongs to, or its kind («Foundations», «Guide»). */
  kicker?: React.ReactNode
  /** The name of the page: its `h1`, or the level `headingLevel` gives. */
  title: React.ReactNode
  /** One or two sentences that say what the page is about, in larger soft text under the name. */
  lead?: React.ReactNode
  /** One quiet line of facts under the lead: who wrote it, when it changed, how long it takes. Text and an `Avatar`, never a control. */
  meta?: React.ReactNode
  /** The id of the name, so a region can be named by it (`aria-labelledby`). */
  titleId?: string | undefined
  /** The name's element, to move the focus to it when the page changes (it takes the focus without a Tab stop). */
  titleRef?: React.Ref<HTMLHeadingElement> | undefined
  /** The level of the name in the page's outline. Default 1: the article is the page; 2 or lower where it sits under a
   * heading of the page (a preview, a card, a pane). The size stays the reading scale's. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined
}

/** The head of a page of reading: a kicker, the name on the reading scale, a lead and one line of facts. */
export function ArticleHeader({ kicker, title, lead, meta, titleId, titleRef, headingLevel = 1 }: ArticleHeaderProps) {
  const Title = `h${headingLevel}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  const headingRef = useMergedRef<HTMLHeadingElement>(titleRef, watchHeading)
  return (
    // Its own width decides the size of the name: a pane, a window and a phone are all narrow places.
    <header data-slot="article-header" className="@container min-w-0">
      {kicker ? <p data-slot="article-kicker" className="mb-3 text-xs font-medium text-ink-mute">{kicker}</p> : null}
      <Title
        ref={headingRef}
        id={titleId}
        tabIndex={-1}
        data-slot="article-title"
        className={cn("font-heading text-3xl text-balance text-ink @lg:text-4xl", FOCUS_TARGET)}
      >
        {title}
      </Title>
      {lead ? <p data-slot="article-lead" className="mt-4 text-lg leading-7 text-pretty text-ink-soft @lg:text-xl @lg:leading-8">{lead}</p> : null}
      {meta ? <div data-slot="article-meta" className="mt-6 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-mute [&_strong]:font-medium [&_strong]:text-ink">{meta}</div> : null}
    </header>
  )
}

export type PullQuoteProps = {
  /** The sentence, as plain text: the quotation marks are the writer's, if any. */
  children: React.ReactNode
  /** Who said it, or where it is from. */
  cite?: React.ReactNode
}

/** A sentence of the text said again, larger, with a slim accent line at its start. */
export function PullQuote({ children, cite }: PullQuoteProps) {
  return (
    <figure data-slot="pull-quote" className="@container my-10 border-s-2 border-accent-mark ps-6">
      <blockquote className="m-0! border-s-0! ps-0! font-heading text-xl leading-8 text-pretty text-ink! @md:text-2xl @md:leading-9">{children}</blockquote>
      {cite ? <figcaption className="mt-3 text-xs text-ink-mute">{cite}</figcaption> : null}
    </figure>
  )
}

export type TextColumnsProps = {
  /** The written elements: paragraphs, short lists, terms. A block is never split between two columns. */
  children: React.ReactNode
}

/** Text that is consulted, in two short columns where its place is wide enough, and in one on a phone. */
export function TextColumns({ children }: TextColumnsProps) {
  return (
    <div data-slot="text-columns" className="@container my-6">
      <div className="gap-8 text-base leading-6 text-ink-soft @md:columns-2 [&>*]:mt-0 [&>*]:mb-3 [&>*]:break-inside-avoid [&_:is(h3,h4,dt)]:text-base [&_:is(h3,h4,dt)]:font-medium [&_:is(h3,h4,dt)]:text-ink [&_dd]:m-0">
        {children}
      </div>
    </div>
  )
}

/** The ids of a note and of its mark in the text, from the note's own id. */
const noteId = (id: string) => `fn-${id}`
const markId = (id: string) => `fnref-${id}`

export type FootnoteRefProps = {
  /** The id of the note it leads to (`Footnotes`' `id`). */
  id: string
  /** Its number, as the foot of the page counts the notes from 1. */
  number: number
}

/** The mark of a note in the text: a small number that leads to the note at the foot of the page. */
export function FootnoteRef({ id, number }: FootnoteRefProps) {
  const words = useWords().article
  return (
    <sup data-slot="footnote-ref" className="ms-0.5 text-2xs leading-none">
      <a id={markId(id)} href={`#${noteId(id)}`} aria-label={words.mark(number)} className={cn('inline-flex leading-normal rounded-sm px-0.5 font-medium text-accent no-underline! touch-area hover:underline!', FOCUS_RING)}>
        {number}
      </a>
    </sup>
  )
}

/** One note at the foot of a page. */
export type Footnote = {
  /** Its id, the one its `FootnoteRef` is given. */
  id: string
  /** What the note says. */
  text: React.ReactNode
}

export type FootnotesProps = {
  /** The notes, in the order their marks come in the text. With none, nothing is drawn. */
  items: readonly Footnote[]
}

/** The notes of a page, numbered at its foot under a quiet line; each leads back to its mark in the text. */
export function Footnotes({ items }: FootnotesProps) {
  const words = useWords().article
  if (items.length === 0) return null
  return (
    <section data-slot="footnotes" aria-label={words.notes} className="mt-12 border-t border-line pt-6">
      <ol className="m-0 list-decimal space-y-2 ps-6 text-sm leading-6 text-ink-soft marker:text-ink-mute">
        {items.map((note, at) => (
          <li key={note.id} id={noteId(note.id)} className="scroll-mt-4 ps-1">
            {note.text}{' '}
            <a href={`#${markId(note.id)}`} aria-label={words.back(at + 1)} className={cn("relative inline-flex rounded-sm align-middle text-ink-mute touch-area hover:text-ink pointer-fine:after:absolute pointer-fine:after:-inset-1.25 pointer-fine:after:content-['']", FOCUS_RING)}>
              <Icon name="undo" className="size-3.5" />
            </a>
          </li>
        ))}
      </ol>
    </section>
  )
}

export type InfoboxProps = {
  /** What the facts are of: the name of the thing, or «Page info». */
  title: string
  /** The facts, a name and a value each. */
  items: readonly (DescriptionItem | null | false | undefined)[]
  /** What stands over the facts: a picture of the thing (a `Thumbnail`, an `<img>`), or a line about it. */
  children?: React.ReactNode
}

/** The facts of the thing a page is about, on a raised surface beside the text. */
export function Infobox({ title, items, children }: InfoboxProps) {
  const id = React.useId()
  return (
    <Card as="section" aria-labelledby={id} data-slot="infobox" gap="md">
      <h2 id={id} className="text-2xs font-medium text-ink-mute">{title}</h2>
      {children}
      <DescriptionList items={items} />
    </Card>
  )
}

/** A page to turn to. */
export type PageTurnTarget = {
  /** The name of the page it leads to. */
  title: React.ReactNode
  /** Its address, for a link the browser follows. */
  href?: string | undefined
  /** What happens on a press, for an app that changes the page itself. */
  onClick?: (() => void) | undefined
}

export type PageTurnProps = {
  /** The page before this one. Absent on the first: the next page keeps its side. */
  previous?: PageTurnTarget | undefined
  /** The page after this one. */
  next?: PageTurnTarget | undefined
}

function Turn({ target, word, end }: { target: PageTurnTarget; word: string; end: boolean }) {
  const look = cn('group flex min-h-(--control-md) min-w-0 flex-1 items-center gap-3 rounded-md py-2 text-start text-ink no-underline pointer-coarse:min-h-11', end && 'justify-end text-end', FOCUS_RING)
  const inside = (
    <>
      {end ? null : <span className="text-ink-mute group-hover:text-ink"><Icon name="back" /></span>}
      <span className="flex min-w-0 flex-col">
        <span className="text-2xs text-ink-mute">{word}</span>
        <span className="truncate text-sm font-medium group-hover:underline">{target.title}</span>
      </span>
      {end ? <span className="text-ink-mute group-hover:text-ink"><Icon name="chevron" className="rtl:-scale-x-100" /></span> : null}
    </>
  )
  return target.href !== undefined ? (
    <a href={target.href} onClick={target.onClick} className={look}>{inside}</a>
  ) : (
    <button type="button" onClick={target.onClick} className={look}>{inside}</button>
  )
}

/** The page before and the page after, at the foot of a page of reading. */
export function PageTurn({ previous, next }: PageTurnProps) {
  const words = useWords().article
  if (!previous && !next) return null
  return (
    <nav data-slot="page-turn" aria-label={words.turn} className="mt-12 flex min-w-0 items-stretch gap-6 border-t border-line pt-4">
      {previous ? <Turn target={previous} word={words.previous} end={false} /> : <span className="flex-1" />}
      {next ? <Turn target={next} word={words.next} end /> : <span className="flex-1" />}
    </nav>
  )
}
