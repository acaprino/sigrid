// The index of a reading page: the sections of an article, each a link to its heading, the one in view marked. It is
// given the sections (`markdownHeadings` reads them from the same Markdown an article is drawn from, or the app lists
// them), and watches their headings itself: the last one at or above the reading line is the current one, said with
// `aria-current` and the accent (R2: what is current). It sits in the inspector of an `AppShell`, or beside the text in
// a wide pane; on a phone the inspector folds and the index with it. The links are plain anchors: the browser brings
// the heading into view and the address keeps the place. An optional progress bar measures the pane holding the text.
import * as React from 'react'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import { useWords } from '../words'

export type OnThisPageItem = {
  /** The id of the heading it points to (`markdownHeadings`' `id`, or the `id` the app gave its heading). */
  id: string
  /** The words of the section, as the index says them. */
  title: string
  /** The depth of the section: 2 (the default) a section of the page, 3 a part inside one, drawn further in. */
  level?: 2 | 3 | undefined
}

export type OnThisPageProps = {
  /** The sections, in the order they are read. With none, nothing is drawn. */
  items: readonly OnThisPageItem[]
  /** The current section's id, when the app knows it; absent, the index watches the headings itself. */
  currentId?: string | undefined
  /** Show reading progress measured from the headings' scroll pane, or the document if it owns the scroll. */
  progress?: boolean | undefined
  className?: string | undefined
}

/** The id of the last heading at or above the reading line. */
function readCurrent(headings: readonly HTMLElement[], line: number): string | undefined {
  let current: string | undefined
  for (const heading of headings) {
    if (heading.getBoundingClientRect().top <= line) current = heading.id
    else break
  }
  return current
}

const findHeadings = (page: Document, ids: readonly string[]) => ids.flatMap((id) => page.getElementById(id) ?? [])
const canScroll = (view: Window, el: Element) => /^(auto|scroll|overlay)$/.test(view.getComputedStyle(el).overflowY)
const scrollRange = (el: Element) => el.scrollHeight - el.clientHeight

type Reading = { value: number; current: string | undefined }

function useReadingProgress(nav: React.RefObject<HTMLElement | null>, key: string, enabled: boolean): Reading | null {
  const [reading, setReading] = React.useState<Reading | null>(null)
  React.useEffect(() => {
    const index = nav.current
    const page = index?.ownerDocument
    const view = page?.defaultView
    if (!enabled || !key || !index || !page || !view) return

    const ids = key.split('\n')
    const documentPane = page.scrollingElement ?? page.documentElement
    let headings: HTMLElement[] = []
    let owner = documentPane
    let frame: number | null = null
    let layoutChanged = false
    let observed = new Set<Element>()

    const measure = () => {
      if (headings.length === 0) return setReading(null)
      const range = scrollRange(owner)
      const value = range <= 0 ? 100 : Math.min(100, Math.max(0, 100 * owner.scrollTop / range))
      const line = owner === documentPane ? view.innerHeight / 4 : owner.getBoundingClientRect().top + owner.clientTop + owner.clientHeight / 4
      const atEnd = range > 0 && range - owner.scrollTop <= 1
      const current = (atEnd ? headings[headings.length - 1]?.id : readCurrent(headings, line)) ?? ids[0]
      setReading((last) => last?.value === value && last.current === current ? last : { value, current })
    }
    const layout = () => {
      headings = findHeadings(page, ids)
      const ancestors: Element[] = []
      for (let el = headings[0]?.parentElement; el && el !== page.body && el !== documentPane; el = el.parentElement) ancestors.push(el)
      const panes = ancestors.filter((el) => canScroll(view, el))
      owner = panes.find((el) => scrollRange(el) > 0) ?? (scrollRange(documentPane) > 0 ? documentPane : panes[0] ?? documentPane)

      // The pane can stay the same size while its content grows. Watch its content boxes and potential owners as well.
      const next = new Set([documentPane, page.body, ...ancestors, ...panes.flatMap((el) => Array.from(el.children))])
      if (sizes) {
        for (const el of observed) if (!next.has(el)) sizes.unobserve(el)
        for (const el of next) if (!observed.has(el)) sizes.observe(el)
      }
      observed = next
    }
    const schedule = (changed: boolean) => {
      layoutChanged ||= changed
      if (frame !== null) return
      frame = view.requestAnimationFrame(() => {
        frame = null
        if (layoutChanged) layout()
        layoutChanged = false
        measure()
      })
    }
    const resize = () => schedule(true)
    const scroll = (e: Event) => {
      if (e.target === owner || (owner === documentPane && (e.target === page || e.target === view))) schedule(false)
    }
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize)
    const changes = typeof MutationObserver === 'undefined' ? null : new MutationObserver((records) => {
      if (records.some(({ target }) => !index.contains(target))) resize()
    })
    layout()
    measure()
    view.addEventListener('scroll', scroll, { capture: true, passive: true })
    view.addEventListener('resize', resize)
    page.addEventListener('load', resize, true)
    changes?.observe(page.body, { childList: true, subtree: true })
    return () => {
      view.removeEventListener('scroll', scroll, true)
      view.removeEventListener('resize', resize)
      page.removeEventListener('load', resize, true)
      changes?.disconnect()
      sizes?.disconnect()
      if (frame !== null) view.cancelAnimationFrame(frame)
    }
  }, [nav, key, enabled])
  return enabled ? reading : null
}

/** The index of a reading page: its sections as links, the one in view marked with the accent. */
export function OnThisPage({ items, currentId, progress = false, className }: OnThisPageProps) {
  const words = useWords().onThisPage
  const ids = items.map((it) => it.id)
  const key = ids.join('\n')
  const nav = React.useRef<HTMLElement>(null)
  const reading = useReadingProgress(nav, key, progress)
  const [seen, setSeen] = React.useState<string | undefined>(undefined)
  React.useEffect(() => {
    if (progress || currentId !== undefined || items.length === 0 || typeof IntersectionObserver === 'undefined') return
    const doc = nav.current?.ownerDocument ?? document
    const view = doc.defaultView ?? window
    const ids = key.split('\n')
    const read = () => setSeen(readCurrent(findHeadings(doc, ids), view.innerHeight / 4) ?? ids[0])
    read()
    // The headings sit in whatever scrolls (the page's body, a pane): watching them cross the reading line with an
    // observer whose margin is that line hears every one of those scrolls without naming the scroller.
    const watcher = new IntersectionObserver(read, { rootMargin: '0px 0px -75% 0px' })
    for (const heading of findHeadings(doc, ids)) watcher.observe(heading)
    return () => watcher.disconnect()
  }, [currentId, key, items.length, progress])
  if (items.length === 0) return null
  const current = currentId ?? reading?.current ?? seen
  return (
    <nav ref={nav} data-slot="on-this-page" aria-label={words.label} className={cn('text-sm', className)}>
      <p data-slot="on-this-page-label" className="mb-2 text-2xs font-medium text-ink-mute">
        {words.label}
      </p>
      {reading && (
        <div
          data-slot="on-this-page-progress"
          role="progressbar"
          aria-label={words.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.floor(reading.value)}
          className="mb-2 h-1 overflow-hidden rounded-sm bg-ink/6"
        >
          <div className="h-full bg-accent-mark" style={{ width: `${reading.value}%` }} />
        </div>
      )}
      <ul className="border-s border-line">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              aria-current={current === it.id ? 'true' : undefined}
              className={cn(
                '-ms-px flex min-h-7 items-center rounded-e-sm border-s border-transparent pe-2 text-ink-soft hover:text-ink active:bg-ink/6 active:text-ink pointer-coarse:min-h-11',
                it.level === 3 ? 'ps-6' : 'ps-3',
                current === it.id && 'border-accent-mark font-medium text-accent hover:text-accent active:text-accent',
                FOCUS_RING,
              )}
            >
              <span className="min-w-0 truncate">{it.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
