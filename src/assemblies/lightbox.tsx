// Pictures looked at one at a time, large: the photos of a message, the screens of a report, the pages of a scan
// that are images. A window that takes most of the screen, the picture whole in it (never cropped), its caption under
// it, where it is among the others («2 of 5»), and two buttons to the one before and the one after, which stay in
// their places and are off at the two ends (R14). The left and right arrows do the same; Esc and the close button
// close it. The app holds which picture is on (`index`) and whether the window is open.
// A file with pages, zoom and «open the original» is an `AttachmentViewer`; this is for pictures that are just looked at.
import * as React from 'react'
import { cn } from '../lib/utils'
import { FOCUS_TARGET } from '../internal/focus-target'
import { Icon } from '../icons'
import { useWords } from '../words'
import { Button } from '../primitives/button'
import { DialogContent, Dialog as DialogRoot, DialogTitle } from '../primitives/dialog'
import { Tooltip } from '../primitives/tooltip'
import { useCloseFocus } from '../components/Dialog'
import { moveMs, moves, springEasing, useMotionAllowed, useMotionSettings } from '../internal/motion'
import { visibleBox } from '../internal/visible-box'

/** One picture. */
export type LightboxImage = {
  id: string
  src: string
  /** What the picture shows, for who cannot see it. */
  alt: string
  /** A line under the picture. */
  caption?: string | undefined
}

export type LightboxProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The name of the set for screen readers and the title of the window («Photos of the site»). */
  title: string
  images: readonly LightboxImage[]
  /** The picture on show, counting from 0, which the app holds. */
  index: number
  onIndexChange: (index: number) => void
  /** The image that opened the viewer and its thumbnail. Keep the same origin while browsing the set. */
  origin?: { imageId: string; element: HTMLImageElement | null } | undefined
  /** The window enters with motion, and a visible origin lets its picture expand and return. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
}

/** Pictures looked at one at a time, large, with the way to the one before and the one after. */
function Lightbox({ open, onOpenChange, title, images, index, onIndexChange, origin, animated }: LightboxProps) {
  const words = useWords().lightbox
  const at = Math.min(Math.max(index, 0), Math.max(images.length - 1, 0))
  const image = images[at]
  const heading = React.useRef<HTMLHeadingElement>(null)
  const media = useMediaFlight(open, image, origin, animated)
  const finalFocus = useCloseFocus(media.open, undefined, media.opener)
  const move = (by: number) => {
    const next = at + by
    if (next >= 0 && next < images.length) onIndexChange(next)
  }
  const arrow = (by: -1 | 1) => {
    const name = by < 0 ? words.previous : words.next
    return (
      <Tooltip label={name} side="top" animated={animated}>
        <Button variant="outline" size="icon" aria-label={name} disabled={by < 0 ? at === 0 : at >= images.length - 1} animated={animated} onClick={() => move(by)}>
          <Icon name={by < 0 ? 'moveLeft' : 'moveRight'} />
        </Button>
      </Tooltip>
    )
  }
  return (
    <DialogRoot open={media.open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent
        animated={animated}
        initialFocus={heading}
        finalFocus={finalFocus}
        ref={media.surface}
        data-lightbox=""
        className="flex h-[calc(100%-2rem)] flex-col gap-3 max-w-5xl"
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return
          // The arrows of the page: the picture before is to the left, whatever the direction of the text.
          if (event.key === 'ArrowLeft') move(-1)
          else if (event.key === 'ArrowRight') move(1)
          else return
          event.preventDefault()
        }}
      >
        {/* The title takes the focus when the viewer opens, so the name is read first: a place to start, not a control,
            drawn without a ring (as the title of `NavPages`). */}
        <DialogTitle ref={heading} tabIndex={-1} className={cn("pe-8", FOCUS_TARGET)}>{title}</DialogTitle>
        {media.image ? (
          <figure data-slot="lightbox-figure" className="flex min-h-0 flex-1 flex-col gap-2">
            {/* The picture whole, on the quiet ground of what is looked at (as the pages of a file). */}
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-md bg-paper-2">
              <img ref={media.picture} key={media.image.id} src={media.image.src} alt={media.image.alt} draggable={false} className="max-h-full max-w-full object-contain outline-1 -outline-offset-1 outline-(--image-outline)" />
            </div>
            {media.image.caption ? <figcaption className="text-sm text-ink-soft wrap-anywhere">{media.image.caption}</figcaption> : null}
          </figure>
        ) : null}
        {/* Left and right are the sides of the pictures, whatever the direction of the text. */}
        <div data-slot="lightbox-actions" dir="ltr" className={cn('flex shrink-0 items-center justify-center gap-3')}>
          {arrow(-1)}
          <span role="status" data-slot="lightbox-count" className="min-w-16 text-center text-xs text-ink-mute tabular-nums">
            {images.length > 0 ? words.count(at + 1, images.length) : ''}
          </span>
          {arrow(1)}
        </div>
      </DialogContent>
    </DialogRoot>
  )
}

type MediaOrigin = NonNullable<LightboxProps['origin']>
type Flight = { imageId: string; image: HTMLImageElement; cancel: () => void }
type PictureBox = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>
type FlightFrame = { box: DOMRect; clip: string }

function flightFrame(flight: Flight | null, imageId: string | undefined): FlightFrame | undefined {
  if (!flight || flight.imageId !== imageId || !flight.image.isConnected) return undefined
  const { image } = flight
  return { box: image.getBoundingClientRect(), clip: image.ownerDocument.defaultView?.getComputedStyle(image).clipPath ?? '' }
}

/** Hold the dialog through its closing layout effect so a controlled close can measure the current picture. */
function useMediaFlight(open: boolean, image: LightboxImage | undefined, origin: MediaOrigin | undefined, animated: boolean | undefined) {
  useMotionSettings()
  const allowed = useMotionAllowed(animated) && moves('media-expand')
  const [present, setPresent] = React.useState(open)
  const surface = React.useRef<HTMLDivElement>(null)
  const picture = React.useRef<HTMLImageElement>(null)
  const opener = React.useRef<HTMLElement | null>(null)
  const shown = React.useRef(image)
  const opened = React.useRef<{ image: LightboxImage | undefined; origin: MediaOrigin | undefined; tried: boolean } | null>(null)
  const running = React.useRef<Flight | null>(null)
  const cancelFrame = React.useRef<(() => void) | null>(null)

  const stop = React.useCallback(() => {
    cancelFrame.current?.()
    cancelFrame.current = null
    running.current?.cancel()
    running.current = null
  }, [])
  React.useLayoutEffect(() => () => {
    stop()
    opened.current = null
  }, [stop])

  const start = React.useCallback(() => {
    if (!open) return
    if (!opened.current) opener.current = origin?.element?.closest<HTMLElement>('button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])') ?? null
    const request = opened.current ??= { image, origin: allowed ? origin : undefined, tried: false }
    const panel = surface.current
    const node = picture.current
    if (request.tried || !node || !panel) return
    request.tried = true
    const from = flightFrame(running.current, image?.id)
    stop()
    const source = request.origin
    if (!allowed || !image || source?.imageId !== image.id || !source.element || request.image?.src !== image.src) return
    const thumbnail = source.element
    running.current = flyPicture(node, panel, thumbnail, image.id, true, from)
    // The full-size copy may get its intrinsic measures just after the dialog mounts, even with a cached image.
    const view = node.ownerDocument.defaultView
    if (!running.current && !node.naturalWidth && view && visibleBox(thumbnail, true)) {
      const frame = view.requestAnimationFrame(() => {
        cancelFrame.current = null
        if (node.isConnected) running.current = flyPicture(node, panel, thumbnail, image.id, true, from)
      })
      cancelFrame.current = () => view.cancelAnimationFrame(frame)
    }
  }, [open, image, allowed, origin, stop])

  const attachSurface = React.useCallback((panel: HTMLDivElement | null) => {
    surface.current = panel
    if (panel) start()
  }, [start])

  React.useLayoutEffect(() => {
    if (!allowed) stop()
    const node = picture.current
    const panel = surface.current
    if (open) {
      shown.current = image
      if (!present) setPresent(true)
      if (opened.current && (opened.current.image?.id !== image?.id || opened.current.image?.src !== image?.src)) stop()
      else start()
    } else if (present) {
      const source = opened.current?.origin
      const current = shown.current
      const samePicture = opened.current?.image?.id === current?.id && opened.current?.image?.src === current?.src
      const from = flightFrame(running.current, current?.id)
      stop()
      if (allowed && node && panel && samePicture && current && source?.imageId === current.id && source.element) {
        running.current = flyPicture(node, panel, source.element, current.id, false, from)
      }
      if (!opener.current?.isConnected || opener.current.matches(':disabled')) opener.current = null
      opened.current = null
      setPresent(false)
    }
  }, [open, present, image, allowed, start, stop])

  return { open: open || (present && allowed && Boolean(opened.current?.origin)), image: open ? image : shown.current, picture, surface: attachSurface, opener }
}

/** Move an inaccessible copy across the dialog boundary while the real image keeps its layout and accessible name. */
function flyPicture(picture: HTMLImageElement, panel: HTMLDivElement, thumbnail: HTMLImageElement, imageId: string, opening: boolean, interrupted?: FlightFrame): Flight | null {
  const doc = picture.ownerDocument
  const positioner = panel.parentElement
  const portal = positioner?.parentElement
  // The dialog's presence owns the portal. The returning image must outlive that portal in its overlay container.
  const container = opening ? portal : portal?.parentNode
  const small = visibleBox(thumbnail, true)
  const full = picture.getBoundingClientRect()
  const view = doc.defaultView
  if (!view || !positioner || !container || !small || !picture.naturalWidth || !thumbnail.naturalWidth ||
      thumbnail.ownerDocument !== doc || full.width <= 0 || full.height <= 0 || typeof picture.animate !== 'function') return null

  const proxy = doc.createElement('img')
  const transform = (rect: PictureBox) => `translate(${rect.left - full.left}px, ${rect.top - full.top}px) scale(${rect.width / full.width}, ${rect.height / full.height})`
  const thumb = thumbnailFrame(small, full, view.getComputedStyle(thumbnail))
  const near = { transform: transform(thumb.box), clipPath: thumb.clip }
  const far = { transform: 'none', clipPath: 'inset(0%)' }
  const start = interrupted ? { transform: transform(interrupted.box), clipPath: interrupted.clip || far.clipPath } : opening ? near : far
  const originals = (opening ? [picture] : [picture, thumbnail]).map((element) => ({ element, opacity: element.style.opacity }))
  proxy.alt = ''
  proxy.setAttribute('aria-hidden', 'true')
  proxy.draggable = false
  proxy.src = picture.currentSrc || picture.src
  const origin = positioner.getBoundingClientRect()
  Object.assign(proxy.style, {
    position: 'fixed', pointerEvents: 'none', transformOrigin: 'top left', objectFit: 'contain',
    top: `${full.top - origin.top}px`, left: `${full.left - origin.left}px`, width: `${full.width}px`, height: `${full.height}px`,
    maxWidth: 'none', zIndex: view.getComputedStyle(positioner).zIndex,
  })
  container.append(proxy)
  for (const { element } of originals) element.style.opacity = '0'
  let animation: Animation
  let active = true
  const clear = () => {
    if (!active) return
    active = false
    proxy.remove()
    for (const { element, opacity } of originals) element.style.opacity = opacity
  }
  try {
    animation = proxy.animate([start, opening ? far : near], {
      duration: moveMs('media-expand'), easing: springEasing().linear, fill: 'both',
    })
  } catch {
    clear()
    return null
  }
  void animation.finished.then(clear, clear)
  return { imageId, image: proxy, cancel: () => { animation.cancel(); clear() } }
}

/** Use the thumbnail's own crop for the small end of the flight. Its image keeps its shape while the crop opens. */
function thumbnailFrame(small: DOMRect, full: DOMRect, style: CSSStyleDeclaration): { box: PictureBox; clip: string } {
  const fit = style.objectFit
  if (fit !== 'cover' && fit !== 'contain') return { box: small, clip: 'inset(0%)' }
  const ratio = (fit === 'cover' ? Math.max : Math.min)(small.width / full.width, small.height / full.height)
  const width = full.width * ratio
  const height = full.height * ratio
  const [x = '50%', y = '50%'] = style.objectPosition.split(' ')
  const offset = (space: number, position: string) => position.endsWith('%') ? space * Number.parseFloat(position) / 100 : space / 2
  const dx = offset(small.width - width, x)
  const dy = offset(small.height - height, y)
  const box = { width, height, left: small.left + dx, top: small.top + dy }
  const cut = (part: number, total: number) => `${Math.max(0, part / total * 100)}%`
  const clip = fit === 'cover' ? `inset(${cut(-dy, height)} ${cut(dx + width - small.width, width)} ${cut(dy + height - small.height, height)} ${cut(-dx, width)})` : 'inset(0%)'
  return { box, clip }
}

export { Lightbox }
