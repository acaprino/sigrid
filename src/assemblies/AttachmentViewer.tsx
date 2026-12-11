// The attachment viewer: a document or a picture opened over the page, in a sheet from the right, with its name, its
// pages one under the other (each keeps its place before its image arrives, and asks for it with `onNeedPage`), the
// zoom in steps (`VIEWER_ZOOMS`), the rotation in quarter turns (a scan that came in sideways) and «Open the original»;
// it says when it is loading and when the file cannot be shown.
// The pages and what the buttons do are the app's.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../primitives/button'
import { Note } from '../components/note'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../primitives/sheet'
import { cn } from '../lib/utils'
import { Icon } from '../icons'
import { useWords } from '../words'
import { FOCUS_RING_INSET } from '../lib/focus'
import { motionCurve, moveMs, moves, useMotionAllowed, useMotionSettings } from '../internal/motion'

/** A page of the document: the measures reserve its place before the image arrives. */
export type ViewerPage = {
  /** Width and height of the page, in any unit (only the ratio matters). */
  width: number
  height: number
  /** The image of the page (a `blob:` or `data:` address). Absent: the page is not drawn yet. */
  src?: string | null | undefined
}

export type AttachmentViewerStatus =
  | { kind: 'loading'; label: string }
  | { kind: 'error'; message: string }
  | { kind: 'ready' }

export type AttachmentViewerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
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
  /** «Open the original»: downloads the file or opens it in the program. Absent: no button. */
  onOpenOriginal?: (() => void) | undefined
  /** The name of the `onOpenOriginal` action. */
  originalLabel?: string | undefined
  /** The sheet enters from the right and a visible loading state gives way to ready content. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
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

/**
 * The preview of an attachment (the app's details sheet opens it with the `preview` prop, the package always exports
 * sixteen components): pages one below the other in a sheet on the right (full width on the phone, a sheet inside the
 * page like a details sheet everywhere else). Only the drawing is here: whoever uses the
 * package opens and draws the document, provides the pages with their measures, provides the image when `onNeedPage`
 * asks for it and chooses the zoom. A page asks for its image only when it is close to entering the view.
 */
export function AttachmentViewer({ open, onOpenChange, title, status, pages = [], zoom = 1, onZoomChange, rotation = 0, onRotationChange, onNeedPage, onOpenOriginal, originalLabel: ownOriginalLabel, animated }: AttachmentViewerProps) {
  const words = useWords().viewer
  const originalLabel = ownOriginalLabel ?? words.openOriginal
  const [current, setCurrent] = useState(0)
  const step = nearestStep(zoom)
  const at = VIEWER_ZOOMS.indexOf(step as (typeof VIEWER_ZOOMS)[number])
  const turns = quarterTurns(rotation)
  const ready = status.kind === 'ready'
  const total = ready ? pages.length : 0
  const position = ready && total > 0 ? words.page(Math.min(current + 1, total), total) : ' '

  // On a narrow sheet (a phone) the name has a row of its own and the controls go under it, so the name is not cut
  // to a word beside six buttons.
  const header = (
    <div className="flex shrink-0 flex-wrap items-center gap-x-1 gap-y-2 border-b border-line px-4 py-3 pe-14 pointer-coarse:py-2">
      <div className="min-w-0 flex-1 @max-[30rem]/sheet:basis-full">
        <SheetTitle className="truncate text-sm text-ink" title={title}>
          {title}
        </SheetTitle>
        <SheetDescription className="text-xs text-ink-mute">{position}</SheetDescription>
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
    body = <PageColumn pages={pages} zoom={step} turns={turns} onNeedPage={onNeedPage} onCurrent={setCurrent} />
  }

  const content = (
    <div className="flex h-full min-h-0 flex-col" data-slot="attachment-viewer">
      {header}
      <ViewerBody open={open} title={title} kind={status.kind} animated={animated}>
        {body}
      </ViewerBody>
    </div>
  )

  return (
    <Sheet open={open} onOpenChange={(next) => onOpenChange(next)}>
      <SheetContent side="right" cover showCloseButton animated={animated} className="gap-0 overflow-hidden p-0 @[40rem]/sheet:max-w-3xl @[64rem]/sheet:max-w-4xl">
        {content}
      </SheetContent>
    </Sheet>
  )
}

/** Fade in ready content only if the loading state had time to paint in the same open sheet. */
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
  pages: ViewerPage[]
  zoom: number
  /** Quarter turns clockwise, 0 to 3. */
  turns: number
  onNeedPage: ((index: number) => void) | undefined
  onCurrent: (index: number) => void
}

/** The pages one below the other. With zoom above 1 the column widens and also scrolls sideways. */
function PageColumn({ pages, zoom, turns, onNeedPage, onCurrent }: PageColumnProps) {
  const words = useWords().viewer
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef({ onNeedPage, onCurrent })
  latest.current = { onNeedPage, onCurrent }
  const ratios = useRef(new Map<number, number>())
  // Where we were in the document (0..1): when the zoom changes, the page being looked at stays more or less the same.
  const place = useRef(0)

  useLayoutEffect(() => {
    const stage = root.current
    if (stage) stage.scrollTop = place.current * stage.scrollHeight
  }, [zoom, turns])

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
      className={cn('relative flex-1 overflow-auto overscroll-contain bg-paper-2 p-3 sm:p-4', FOCUS_RING_INSET)}
      tabIndex={0}
      aria-label={words.pages}
      onScroll={(event) => {
        const stage = event.currentTarget
        if (stage.scrollHeight > 0) place.current = stage.scrollTop / stage.scrollHeight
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
