// The frame of a page that is read whole: an article, a page of a wiki, of help, of a handbook. One column of text on
// a reading measure (65 characters), centred in its place, and beside it, where there is room, a narrow column that
// stays in sight while the text scrolls: the index of the page (`OnThisPage`) and what else is about the page (an
// `Infobox`, the pages that link here). It is the content of an `AppShell`, or of the main pane of a `ContentSplit`:
// the pages of the wiki are the sidebar's (a `Tree`, a `NavList`), the actions on the page the toolbar's.
// In a narrow place (a pane, a small window, a phone) there is one column: the index folds into a `Disclosure` above
// the text, closed, so the page still starts with its name, and the rest of the side comes after the text. The frame
// reads its own width, not the window's, and draws each part once, so the index watches the headings once.
// It scrolls with its place (a `Page`, the content of the frame): it sets no height and holds no scroll of its own.
import * as React from "react"
import { Disclosure } from "../components/disclosure"
import { useWords } from "../words"

/** The width, in px, from which the side column stands beside the text: the measure, the side and the room between. */
const BESIDE = 840

export type ReadingLayoutProps = {
  /** The head of the page (`ArticleHeader`), over the text and as wide as it. */
  header?: React.ReactNode
  /** The index of the page (`OnThisPage`): at the head of the side column, or folded above the text in a narrow place. */
  index?: React.ReactNode
  /** What else is about the page (an `Infobox`, the pages that link here): under the index, or after the text in a narrow place. */
  aside?: React.ReactNode
  /** The name of the side column for screen readers («About this page»). */
  asideLabel?: string | undefined
  /** The foot of the page, under the text and as wide as it: `Footnotes`, `PageTurn`. */
  footer?: React.ReactNode
  /** The side column is beside the text or not: told when it changes, for an app that moves its own parts with it. */
  onBesideChange?: ((beside: boolean) => void) | undefined
  /** The text: a `Prose size="lg"`, or a `MarkdownBlocks variant="article" size="lg"`. */
  children: React.ReactNode
}

/** A page of reading: the text on a reading measure, with its index and its facts beside it where there is room. */
export function ReadingLayout({ header, index, aside, asideLabel, footer, onBesideChange, children }: ReadingLayoutProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const words = useWords().onThisPage
  const [beside, setBeside] = React.useState(false)
  const told = React.useRef(onBesideChange)
  told.current = onBesideChange

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === "undefined") return
    const read = (width: number) => {
      // Not laid out yet: it measures nothing, and stays as it is.
      if (width > 0) setBeside(width >= BESIDE)
    }
    read(el.getBoundingClientRect().width)
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) read(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  React.useEffect(() => { told.current?.(beside) }, [beside])

  const side = index || aside
  return (
    <div ref={root} data-slot="reading-layout" data-beside={beside ? "" : undefined} className="w-full min-w-0">
      <div className={beside ? "mx-auto flex w-full max-w-5xl items-start justify-center gap-12 px-6 py-12" : "mx-auto w-full max-w-prose px-4 py-8"}>
        <article className="min-w-0 max-w-prose flex-1">
          {header}
          {!beside && index ? (
            <div data-slot="reading-index" className="mt-6 border-y border-line py-1 [&_[data-slot=on-this-page-label]]:hidden">
              <Disclosure label={words.label}>{index}</Disclosure>
            </div>
          ) : null}
          <div data-slot="reading-text" className={header ? "mt-10" : undefined}>{children}</div>
          {footer}
          {!beside && aside ? <aside aria-label={asideLabel} data-slot="reading-aside" className="mt-12 flex flex-col gap-6">{aside}</aside> : null}
        </article>
        {beside && side ? (
          <aside aria-label={asideLabel} data-slot="reading-aside" className="sticky top-8 flex w-56 shrink-0 flex-col gap-8">
            {index}
            {aside}
          </aside>
        ) : null}
      </div>
    </div>
  )
}
