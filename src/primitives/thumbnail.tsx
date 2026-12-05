import { useCallback, useEffect, useRef, useState } from 'react'
import { kindIcon, type ItemKind } from '../internal/kinds'
import { cn } from '../lib/utils'

/**
 * The only sources a thumbnail accepts: a JPEG or PNG image in base64, whole in the string. No `javascript:`,
 * `data:text/html`, `data:image/svg+xml` (it can carry script), `http:` or `blob:`: the thumbnail comes from the app as
 * a data URL and no other value must ever reach `src`.
 */
const SAFE_THUMBNAIL = /^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/

/** The string if it is an acceptable thumbnail (`data:image/jpeg;base64,…` or `data:image/png;base64,…`), otherwise null. */
export function safeThumbnail(src: string | null | undefined): string | null {
  return typeof src === 'string' && SAFE_THUMBNAIL.test(src) ? src : null
}

const SIZE = { sheet: 'size-16', row: 'size-10' } as const
const IMAGE = 'absolute inset-0 size-full object-cover'

export type ThumbnailProps = {
  /** The final JPEG or PNG data URL. If it is unavailable, the preview or neutral placeholder stays visible. */
  src: string | null | undefined
  /** A small JPEG or PNG data URL shown blurred until the final image is ready. */
  previewSrc?: string | null | undefined
  /** The mark of the neutral box. */
  kind: ItemKind
  /** 64px in the details, 40px on the rows. */
  size: keyof typeof SIZE
  /**
   * The name for assistive technology (the kind: «file»), or null if the row already says it or it is not needed. The
   * image always has an empty `alt`: the title next to it already says what it is.
   */
  label: string | null
  /**
   * A click on the thumbnail does what «Open» does. It is a button (never a link), out of the Tab order and hidden from
   * assistive technology: for keyboard and screen readers there is already «Open» in the same row, and two buttons with
   * the same name would be a duplicate.
   */
  onOpen?: (() => void) | undefined
}

function useThumbnailImage(src: string | null) {
  const [status, setStatus] = useState({ src, ready: false })
  if (status.src !== src) setStatus({ src, ready: false })

  const ref = useCallback((image: HTMLImageElement | null) => {
    if (!image) return
    let active = true
    const reveal = () => {
      if (active && image.naturalWidth > 0) setStatus({ src, ready: true })
    }
    if (typeof image.decode === 'function') {
      // The hidden image can decode from cache too. If decoding fails, keep the current fallback.
      void image.decode().then(reveal, () => {})
    } else {
      image.addEventListener('load', reveal)
      if (image.complete) reveal()
    }
    return () => {
      active = false
      image.removeEventListener('load', reveal)
    }
  }, [src])
  return { ref, ready: status.src === src && status.ready }
}

/** A still, square thumbnail with a blurred preview or a neutral placeholder in the same space. */
export function Thumbnail({ src, previewSrc, kind, size, label, onOpen }: ThumbnailProps) {
  const safe = safeThumbnail(src)
  const preview = safeThumbnail(previewSrc)
  const image = useThumbnailImage(safe)
  const previewSource = image.ready || preview === safe ? null : preview
  const previewImage = useThumbnailImage(previewSource)
  const variant = image.ready ? 'image' : previewImage.ready ? 'preview' : 'placeholder'
  const Icon = kindIcon(kind)
  const frame = cn(
    'relative flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-paper-2',
    'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:outline-1 after:-outline-offset-1 after:outline-(--image-outline)',
    SIZE[size],
  )
  const content = (
    <>
      {variant === 'placeholder' && <Icon aria-hidden="true" className="size-4 text-ink-mute" />}
      {previewSource && (
        <img
          key={`preview:${previewSource}`}
          ref={previewImage.ref}
          src={previewSource}
          alt=""
          draggable={false}
          data-slot="thumbnail-preview"
          className={cn(IMAGE, 'scale-125 blur-[2px]', !previewImage.ready && 'invisible')}
        />
      )}
      {safe && (
        <img
          key={safe}
          ref={image.ref}
          src={safe}
          alt=""
          draggable={false}
          data-slot="thumbnail-image"
          className={cn(IMAGE, !image.ready && 'invisible')}
        />
      )}
    </>
  )
  const name = label ? <span role="img" aria-label={label} className="sr-only" /> : null
  if (onOpen) {
    return (
      <>
        <button type="button" tabIndex={-1} aria-hidden="true" data-slot="thumbnail" data-thumbnail={variant} onClick={onOpen} className={frame}>
          {content}
        </button>
        {name}
      </>
    )
  }
  return (
    <>
      <span aria-hidden="true" data-slot="thumbnail" data-thumbnail={variant} className={frame}>
        {content}
      </span>
      {name}
    </>
  )
}

/**
 * Asks for a thumbnail only once per mounted row: when `when` becomes true it calls `onNeed(id)`, then never again for
 * that id, even if the value stays null (no loop). It draws nothing.
 */
export function NeedThumbnail({ id, when, onNeed }: { id: string; when: boolean; onNeed?: ((id: string) => void) | undefined }) {
  const asked = useRef<string | null>(null)
  const latest = useRef(onNeed)
  useEffect(() => {
    latest.current = onNeed
  })
  const has = Boolean(onNeed)
  useEffect(() => {
    if (!when || !has || asked.current === id) return
    asked.current = id
    latest.current?.(id)
  }, [id, when, has])
  return null
}
