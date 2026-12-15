// The attachment viewer: a document or a picture opened over the page in a sheet from the right, or embedded inline
// inside a pane (`presentation="inline"`), with its name, its pages one under the other (each keeps its place before
// its image arrives, and asks for it with `onNeedPage`), the zoom in steps (`VIEWER_ZOOMS`), the rotation in quarter
// turns (a scan that came in sideways), «Open the original» and optional scroll-sync controls via `ref` and
// `onScrollPositionChange`; it says when it is loading and when the file cannot be shown.
// The pages and what the buttons do are the app's.
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { Button } from '../primitives/button'
import { Note } from '../components/note'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../primitives/sheet'
import { cn } from '../lib/utils'
import { Icon } from '../icons'
import { useWords } from '../words'
import { FOCUS_RING_INSET } from '../lib/focus'
import { motionCurve, moveMs, moves, useMotionAllowed, useMotionSettings } from '../internal/motion'

/** How the viewer appears: over the page as a right-hand sheet (default), or embedded inside a pane. */
export type AttachmentViewerPresentation = 'sheet' | 'inline'

/** A page of the document: the measures reserve its place before the image arrives. */
export type ViewerPage = {
  /** Width and height of the page, in any unit (only the ratio matters). */
  width: number
  height: number
  /** The image of the page (a `blob:` or `data:` address). Absent: the page is not drawn yet. */
  src?: string | null | undefined
}

/** Vertical scroll position inside the viewer's page column, used to synchronize scrolling with another pane. */
export type ViewerScrollPosition = {
  /** Overall vertical scroll progress across the scrollable distance (`0` at top, `1` at bottom). */
  readonly fraction: number
  /** Zero-based index of the page currently crossing the reading line. */
  readonly page: number
  /** Progress through `page` (`0` at the top of the page, `1` at its bottom). */
  readonly pageFraction: number
}

/** Imperative scroll controls exposed through `ref` for parallel scrolling or jumping to a page. */
export type AttachmentViewerHandle = {
  /** Scroll so the reading line lands at `pageFraction` (`0..1`, default `0`) inside zero-based `page`. */
  scrollToPage(page: number, pageFraction?: number): void
  /** Scroll to an overall vertical fraction (`0..1`) of the scrollable distance. */
  scrollToFraction(fraction: number): void
  /** Read the current scroll position, or `null` when pages are not mounted. */
  getScrollPosition(): ViewerScrollPosition | null
}

export type AttachmentViewerStatus =
  | { kind: 'loading'; label: string }
  | { kind: 'error'; message: string }
  | { kind: 'ready' }

export type AttachmentViewerProps = {
  ref?: Ref<AttachmentViewerHandle> | undefined
  /** How the viewer is presented: `'sheet'` (default overlay sheet) or `'inline'` (fills its parent pane). */
  presentation?: AttachmentViewerPresentation | undefined
  /** Whether the viewer is open. Required for `'sheet'`; defaults to `true` for `'inline'`. */
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  /** The name of the file. */
  title: string
  status: AttachmentViewerStatus
  /** The pages, in order. They are only looked at when `status.kind === 'ready'`. */
  pages?: ViewerPage[] | undefined
  /** Zoom: 1 is the width of the column. Chosen by whoever uses the package (also to draw sharp). */
  zoom?: number | undefined
  onZoomChange?: ((zoom: number) => void) | undefined
  /** Quarter turns clockwise of every page: 0 upright, 1 on its right side, 2 upside down, 3 on its left side. */
  rotation?: number | undefined
  /** The two rotate buttons were pressed: the new count of quarter turns (0 to 3). Absent: no buttons. */
  onRotationChange?: ((rotation: number) => void) | undefined
  /** A page has entered (or is about to enter) the view: whoever uses the package draws it and provides `src`. */
  onNeedPage?: ((index: number) => void) | undefined
  /** Called when the most visible page index changes (zero-based). */
  onCurrentPageChange?: ((index: number) => void) | undefined
  /** Called when the user scrolls the page column, for synchronizing another pane in parallel. */
  onScrollPositionChange?: ((position: ViewerScrollPosition) => void) | undefined
  /** «Open the original»: downloads the file or opens it in the program. Absent: no button. */
  onOpenOriginal?: (() => void) | undefined
  /** The name of the `onOpenOriginal` action. */
  originalLabel?: string | undefined
  /** Extra controls placed at the end of the header bar (for example a scroll-sync toggle or a pane close button). */
  tools?: ReactNode | undefined
  /** In `'inline'` mode, cap height to `--scroll-bounded` so the viewer scrolls inside a regular page instead of filling a pane. */
  bounded?: boolean | undefined
  /** The sheet enters from the right and a visible loading state gives way to ready content. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

/** The zoom steps: the width of the column is 1. */
export const VIEWER_ZOOMS = [0.5, 0.75, 1, 1.5, 2, 3] as const

const percent = (zoom: number) => `${Math.round(zoom * 100)}%`

/** The step nearest to `zoom`, for when the caller sends a value that is not in the list. */
function nearestStep(zoom: number): number {
  return VIEWER_ZOOMS.reduce((best, step) => (Math.abs(step - zoom) < Math.abs(best - zoom) ? step : best), 1 as number)
}

/** Any count of quarter turns as one of 0, 1, 2, 3; what is not a number is upright. */
const quarterTurns = (rotation: number) => (Number.isFinite(rotation) ? ((Math.round(rotation) % 4) + 4) % 4 : 0)

function measurePages(stage: HTMLElement): { start: number; span: number; boxes: Array<{ top: number; height: number }> } {
  const items = Array.from(stage.querySelectorAll<HTMLElement>('[data-page]'))
  if (items.length === 0) return { start: 0, span: 1, boxes: [] }
  const stageRect = stage.getBoundingClientRect()
  const boxes = items.map((item) => {
    const rect = item.getBoundingClientRect()
    return { top: rect.top - stageRect.top + stage.scrollTop, height: Math.max(1, rect.height) }
  })
  const first = boxes[0]!
  const last = boxes[boxes.length - 1]!
  return { start: first.top, span: Math.max(1, last.top + last.height - first.top), boxes }
}

function readScrollPosition(stage: HTMLElement): ViewerScrollPosition | null {
  const { start, span, boxes } = measurePages(stage)
  if (boxes.length === 0) return null
  const maxScroll = Math.max(0, stage.scrollHeight - stage.clientHeight)
  const fraction = maxScroll > 0 ? Math.min(1, Math.max(0, stage.scrollTop / maxScroll)) : 0
  const y = start + fraction * span
  for (let index = 0; index < boxes.length; index += 1) {
    const box = boxes[index]!
    const next = boxes[index + 1]
    if (y <= box.top + box.height || !next) {
      return { fraction, page: index, pageFraction: Math.min(1, Math.max(0, (y - box.top) / box.height)) }
    }
    if (y < next.top) {
      return { fraction, page: index, pageFraction: 1 }
    }
  }
  return { fraction, page: boxes.length - 1, pageFraction: 1 }
}

/**
 * The preview of an attachment: pages one below the other in a right-hand sheet (default) or embedded inline inside a
 * pane (`presentation="inline"`). Only the drawing is here: whoever uses the package opens and draws the document,
 * provides the pages with their measures, provides the image when `onNeedPage` asks for it and chooses the zoom. A
 * page asks for its image only when it is close to entering the view.
 */
export function AttachmentViewer({
  ref,
  presentation = 'sheet',
  open,
  onOpenChange,
  title,
  status,
  pages = [],
  zoom = 1,
  onZoomChange,
  rotation = 0,
  onRotationChange,
  onNeedPage,
  onCurrentPageChange,
  onScrollPositionChange,
  onOpenOriginal,
  originalLabel: ownOriginalLabel,
  tools,
  bounded = false,
  animated,
  className,
}: AttachmentViewerProps) {
  const words = useWords().viewer
  const inline = presentation === 'inline'
  const isOpen = inline ? (open ?? true) : Boolean(open)
  const originalLabel = ownOriginalLabel ?? words.openOriginal
  const [current, setCurrent] = useState(0)
  const lastCurrent = useRef(0)
  const columnRef = useRef<AttachmentViewerHandle>(null)
  const step = nearestStep(zoom)
  const at = VIEWER_ZOOMS.indexOf(step as (typeof VIEWER_ZOOMS)[number])
  const turns = quarterTurns(rotation)
  const ready = status.kind === 'ready'
  const total = ready ? pages.length : 0
  const position = ready && total > 0 ? words.page(Math.min(current + 1, total), total) : '\u00A0'

  useEffect(() => {
    setCurrent(0)
    lastCurrent.current = 0
  }, [title, ready, isOpen])

  const handleCurrent = useCallback(
    (index: number) => {
      setCurrent(index)
      if (lastCurrent.current !== index) {
        lastCurrent.current = index
        onCurrentPageChange?.(index)
      }
    },
    [onCurrentPageChange],
  )

  useImperativeHandle(
    ref,
    (): AttachmentViewerHandle => ({
      scrollToPage: (page, pageFraction) => columnRef.current?.scrollToPage(page, pageFraction),
      scrollToFraction: (fraction) => columnRef.current?.scrollToFraction(fraction),
      getScrollPosition: () => columnRef.current?.getScrollPosition() ?? null,
    }),
    [],
  )

  // On a narrow sheet or pane the name has a row of its own and the controls go under it, so the name is not cut
  // to a word beside six buttons.
  const header = (
    <div className={cn('flex shrink-0 flex-wrap items-center gap-x-1 gap-y-2 border-b border-line px-4 py-3 pointer-coarse:py-2', !inline && 'pe-14')}>
      <div className="min-w-0 flex-1 @max-[30rem]/viewer:basis-full">
        {inline ? (
          <>
            <div className="truncate text-sm font-medium text-ink" title={title}>
              {title}
            </div>
            <div className="text-xs text-ink-mute tabular-nums">
              {position}
            </div>
          </>
        ) : (
          <>
            <SheetTitle className="truncate text-sm text-ink" title={title}>
              {title}
            </SheetTitle>
            <SheetDescription className="text-xs text-ink-mute">{position}</SheetDescription>
          </>
        )}
      </div>
      {ready && onZoomChange ? (
        <div className="flex shrink-0 items-center" role="group" aria-label={words.zoom}>
          <Button variant="ghost" size="icon-sm" aria-label={words.zoomOut} disabled={at <= 0} onClick={() => onZoomChange(VIEWER_ZOOMS[Math.max(0, at - 1)] ?? 1)}>
            <Icon name="minus" />
          </Button>
          <span className="min-w-12 px-1 text-center text-xs text-ink-soft tabular-nums" aria-live="polite">
            {percent(step)}
          </span>
          <Button variant="ghost" size="icon-sm" aria-label={words.zoomIn} disabled={at >= VIEWER_ZOOMS.length - 1} onClick={() => onZoomChange(VIEWER_ZOOMS[Math.min(VIEWER_ZOOMS.length - 1, at + 1)] ?? 1)}>
            <Icon name="plus" />
          </Button>
        </div>
      ) : null}
      {ready && onRotationChange ? (
        <div className="flex shrink-0 items-center" role="group" aria-label={words.rotate}>
          <Button variant="ghost" size="icon-sm" aria-label={words.rotateLeft} title={words.rotateLeft} onClick={() => onRotationChange(quarterTurns(turns - 1))}>
            <Icon name="rotate-left" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={words.rotateRight} title={words.rotateRight} onClick={() => onRotationChange(quarterTurns(turns + 1))}>
            <Icon name="rotate-right" />
          </Button>
        </div>
      ) : null}
      {/* When the file cannot be shown, «Open the original» is the answer of the note in the body: not twice. */}
      {onOpenOriginal && status.kind !== 'error' ? (
        <Button variant="ghost" size="icon-sm" aria-label={originalLabel} title={originalLabel} onClick={onOpenOriginal}>
          <Icon name="download" />
        </Button>
      ) : null}
      {tools ? <div className="flex shrink-0 items-center gap-1">{tools}</div> : null}
    </div>
  )

  let body: ReactNode
  if (status.kind === 'loading') {
    body = (
      // The words alone: a spinning icon would be a loop (the motion rules allow loops only for loading skeletons).
      <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-sm text-ink-soft">
        {status.label}
      </div>
    )
  } else if (status.kind === 'error') {
    body = (
      // A failure has one look in every app: a `Note` with `tone="error"` (its icon, its red, «Error» read before the
      // sentence, announced as it appears), with the original as what to do instead. Nothing to try again here: the
      // app that opens the file gives a new status.
      <div className="flex flex-1 flex-col items-center justify-center p-6">
        <Note
          tone="error"
          title={status.message}
          className="max-w-md"
          actions={
            onOpenOriginal ? (
              <Button variant="outline" onClick={onOpenOriginal}>
                {originalLabel}
              </Button>
            ) : undefined
          }
        />
      </div>
    )
  } else {
    body = (
      <PageColumn
        ref={columnRef}
        pages={pages}
        zoom={step}
        turns={turns}
        onNeedPage={onNeedPage}
        onCurrent={handleCurrent}
        onScrollPositionChange={onScrollPositionChange}
      />
    )
  }

  if (inline) {
    if (!isOpen) return null
    return (
      <section
        aria-label={title}
        data-slot="attachment-viewer"
        data-presentation="inline"
        className={cn(
          '@container/viewer flex min-h-0 flex-col bg-paper text-ink',
          bounded ? 'max-h-(--scroll-bounded) overflow-hidden rounded-md border border-line' : 'h-full',
          className,
        )}
      >
        {header}
        <ViewerBody open={isOpen} title={title} kind={status.kind} animated={animated}>
          {body}
        </ViewerBody>
      </section>
    )
  }

  const content = (
    <div className={cn('@container/viewer flex h-full min-h-0 flex-col', className)} data-slot="attachment-viewer" data-presentation="sheet">
      {header}
      <ViewerBody open={isOpen} title={title} kind={status.kind} animated={animated}>
        {body}
      </ViewerBody>
    </div>
  )

  return (
    <Sheet open={isOpen} onOpenChange={(next) => onOpenChange?.(next)}>
      <SheetContent side="right" cover showCloseButton animated={animated} className="gap-0 overflow-hidden p-0 @[40rem]/sheet:max-w-3xl @[64rem]/sheet:max-w-4xl">
        {content}
      </SheetContent>
    </Sheet>
  )
}

/** Fade in ready content only if the loading state had time to paint in the same open viewer. */
function ViewerBody({ open, title, kind, animated, children }: {
  open: boolean
  title: string
  kind: AttachmentViewerStatus['kind']
  animated: boolean | undefined
  children: ReactNode
}) {
  const region = useRef<HTMLDivElement>(null)
  const shown = useRef<string | null>(null)
  useMotionSettings()
  const allowed = useMotionAllowed(animated) && moves('result-arrival')

  useLayoutEffect(() => {
    const node = region.current
    const view = node?.ownerDocument.defaultView
    const loadingWasShown = shown.current === title
    shown.current = null
    if (!node || !view || !open || !allowed) return

    if (kind === 'loading') {
      let frame = view.requestAnimationFrame(() => {
        // The first callback runs before paint. Reaching the next frame means loading was actually on screen.
        frame = view.requestAnimationFrame(() => { shown.current = title })
      })
      return () => view.cancelAnimationFrame(frame)
    }
    if (kind === 'ready' && loadingWasShown && typeof node.animate === 'function') {
      const animation = node.animate({ opacity: [0, 1] }, {
        duration: moveMs('result-arrival'), easing: `cubic-bezier(${motionCurve('enter').join(', ')})`,
      })
      return () => animation.cancel()
    }
  }, [open, title, kind, allowed])

  return <div ref={region} className="flex min-h-0 flex-1 flex-col">{children}</div>
}

type PageColumnProps = {
  ref?: Ref<AttachmentViewerHandle> | undefined
  pages: ViewerPage[]
  zoom: number
  /** Quarter turns clockwise, 0 to 3. */
  turns: number
  onNeedPage: ((index: number) => void) | undefined
  onCurrent: (index: number) => void
  onScrollPositionChange: ((position: ViewerScrollPosition) => void) | undefined
}

/** The pages one below the other. With zoom above 1 the column widens and also scrolls sideways. */
function PageColumn({ ref, pages, zoom, turns, onNeedPage, onCurrent, onScrollPositionChange }: PageColumnProps) {
  const words = useWords().viewer
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef({ onNeedPage, onCurrent, onScrollPositionChange })
  latest.current = { onNeedPage, onCurrent, onScrollPositionChange }
  const ratios = useRef(new Map<number, number>())
  // Where we were in the document (0..1): when the zoom changes, the page being looked at stays more or less the same.
  const place = useRef(0)
  // Remember the target of a programmatic scroll so its resulting scroll event does not loop back to a synced pane.
  const programmatic = useRef<{ target: number; frame: number } | null>(null)

  const clearProgrammatic = useCallback(() => {
    const active = programmatic.current
    if (!active) return
    if (active.frame) cancelAnimationFrame(active.frame)
    programmatic.current = null
  }, [])

  const applyProgrammaticScroll = useCallback(
    (stage: HTMLElement, rawTarget: number) => {
      const maxScroll = Math.max(0, stage.scrollHeight - stage.clientHeight)
      const target = Math.min(maxScroll, Math.max(0, rawTarget))
      if (Math.abs(stage.scrollTop - target) < 0.5) {
        if (stage.scrollHeight > 0) place.current = stage.scrollTop / stage.scrollHeight
        return
      }
      clearProgrammatic()
      programmatic.current = { target, frame: 0 }
      stage.scrollTop = target
      const applied = stage.scrollTop
      if (stage.scrollHeight > 0) place.current = applied / stage.scrollHeight
      const view = stage.ownerDocument.defaultView
      let frame = 0
      if (view) {
        frame = view.requestAnimationFrame(() => {
          frame = view.requestAnimationFrame(() => {
            if (programmatic.current?.target === applied) programmatic.current = null
          })
          if (programmatic.current) programmatic.current.frame = frame
        })
      }
      programmatic.current = { target: applied, frame }
    },
    [clearProgrammatic],
  )

  useEffect(() => clearProgrammatic, [clearProgrammatic])

  useImperativeHandle(
    ref,
    (): AttachmentViewerHandle => ({
      scrollToPage: (page, pageFraction = 0) => {
        const stage = root.current
        if (!stage) return
        const { start, span, boxes } = measurePages(stage)
        if (boxes.length === 0) return
        const clampedPage = Math.min(Math.max(0, Math.floor(page)), boxes.length - 1)
        const clampedFraction = Number.isFinite(pageFraction) ? Math.min(1, Math.max(0, pageFraction)) : 0
        const box = boxes[clampedPage]!
        const overall = Math.min(1, Math.max(0, (box.top + clampedFraction * box.height - start) / span))
        const maxScroll = Math.max(0, stage.scrollHeight - stage.clientHeight)
        applyProgrammaticScroll(stage, overall * maxScroll)
      },
      scrollToFraction: (fraction) => {
        const stage = root.current
        if (!stage) return
        const clamped = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0
        const maxScroll = Math.max(0, stage.scrollHeight - stage.clientHeight)
        applyProgrammaticScroll(stage, clamped * maxScroll)
      },
      getScrollPosition: () => (root.current ? readScrollPosition(root.current) : null),
    }),
    [applyProgrammaticScroll],
  )

  useLayoutEffect(() => {
    const stage = root.current
    if (stage) applyProgrammaticScroll(stage, place.current * stage.scrollHeight)
  }, [zoom, turns, applyProgrammaticScroll])

  useEffect(() => {
    const stage = root.current
    if (!stage) return
    const items = Array.from(stage.querySelectorAll<HTMLElement>('[data-page]'))
    // Without IntersectionObserver (tests in jsdom, old engines) only the first pages are requested.
    if (typeof IntersectionObserver === 'undefined') {
      items.slice(0, 3).forEach((_, index) => latest.current.onNeedPage?.(index))
      return
    }
    ratios.current.clear()
    const need = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) latest.current.onNeedPage?.(Number((entry.target as HTMLElement).dataset.page))
      },
      // One page before and one after: when scrolling, it is already drawn.
      { root: stage, rootMargin: '100% 0px' },
    )
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) ratios.current.set(Number((entry.target as HTMLElement).dataset.page), entry.intersectionRatio)
        let best = -1
        let bestRatio = 0
        for (const [index, ratio] of ratios.current) if (ratio > bestRatio || (ratio === bestRatio && ratio > 0 && index < best)) [best, bestRatio] = [index, ratio]
        if (best >= 0) latest.current.onCurrent(best)
      },
      { root: stage, threshold: [0, 0.25, 0.5, 0.75, 1] },
    )
    for (const item of items) {
      need.observe(item)
      seen.observe(item)
    }
    return () => {
      need.disconnect()
      seen.disconnect()
    }
  }, [pages.length, zoom, turns])

  return (
    <div
      ref={root}
      className={cn('relative min-h-0 flex-1 overflow-auto overscroll-contain bg-paper-2 p-3 sm:p-4', FOCUS_RING_INSET)}
      tabIndex={0}
      aria-label={words.pages}
      onScroll={(event) => {
        const stage = event.currentTarget
        if (stage.scrollHeight > 0) place.current = stage.scrollTop / stage.scrollHeight
        const active = programmatic.current
        if (active) {
          if (Math.abs(stage.scrollTop - active.target) < 2) {
            clearProgrammatic()
            return
          }
          clearProgrammatic()
        }
        if (latest.current.onScrollPositionChange) {
          const position = readScrollPosition(stage)
          if (position) latest.current.onScrollPositionChange(position)
        }
      }}
    >
      <div className={cn('flex flex-col gap-3', zoom < 1 && 'mx-auto')} style={{ width: `${zoom * 100}%` }}>
        {pages.map((page, index) => {
          const width = Math.max(page.width, 1)
          const height = Math.max(page.height, 1)
          // On its side the page takes the place of its turned measures, and the image, laid out with the measures it
          // was drawn with, turns about the middle of that place.
          const sideways = turns % 2 === 1
          return (
          <div
            key={index}
            data-page={index}
            role="img"
            aria-label={words.page(index + 1, pages.length)}
            // A page is a raised sheet: the sm shadow (with its 1px edge), no extra ring (R4).
            className="relative w-full overflow-hidden rounded-sm bg-raised shadow-sm"
            style={{ aspectRatio: sideways ? `${height} / ${width}` : `${width} / ${height}` }}
          >
            {page.src ? (
              <img src={page.src} alt="" draggable={false} className="absolute max-w-none select-none outline-1 -outline-offset-1 outline-(--image-outline)"
                style={{
                  top: '50%', left: '50%',
                  width: sideways ? `${(width / height) * 100}%` : '100%',
                  height: sideways ? `${(height / width) * 100}%` : '100%',
                  transform: `translate(-50%, -50%) rotate(${turns * 90}deg)`,
                }} />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-xs text-ink-mute">{index + 1}</span>
            )}
          </div>
          )
        })}
      </div>
    </div>
  )
}
