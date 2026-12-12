// Targets that keep their own horizontal gesture inside a page navigation surface.
import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'

const OWN_GESTURE = [
  '[data-scroll-x]', '[data-scroll-shade="x"]', '[data-slot="item-row-swipe"]', '[data-swipe-own]',
  'button', 'a[href]', 'textarea', 'input', 'select', '[role="slider"]', '[contenteditable]:not([contenteditable="false"])',
].join(', ')

export function ownsSwipe(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(OWN_GESTURE) !== null
}

export function captureSwipe(target: Element, id: number): void {
  try { target.setPointerCapture?.(id) } catch { /* The pointer can end before capture. */ }
}

export function releaseSwipe(target: Element, id: number): void {
  try {
    if (target.hasPointerCapture?.(id)) target.releasePointerCapture(id)
  } catch { /* The browser may already have released it. */ }
}

/** Watch only while one finger is down. Its partner can land outside the captured element. */
export function usePinchCancel() {
  const remove = useRef<(() => void) | null>(null)
  useLayoutEffect(() => () => remove.current?.(), [])
  return ({ currentTarget, pointerId, pointerType }: ReactPointerEvent, cancel: () => void) => {
    remove.current?.()
    if (pointerType !== 'touch') return
    const doc = currentTarget.ownerDocument
    const stop = () => {
      doc.removeEventListener('pointerdown', another, true)
      doc.removeEventListener('pointerup', end, true)
      doc.removeEventListener('pointercancel', end, true)
      remove.current = null
    }
    const another = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || event.pointerId === pointerId) return
      stop()
      cancel()
      releaseSwipe(currentTarget, pointerId)
    }
    const end = (event: PointerEvent) => {
      if (event.pointerId === pointerId) stop()
    }
    remove.current = stop
    doc.addEventListener('pointerdown', another, true)
    doc.addEventListener('pointerup', end, true)
    doc.addEventListener('pointercancel', end, true)
  }
}

/** A touch seeks on release or after horizontal intent. Vertical scrolling and a pinch leave the playhead alone. */
export function useTrackSeek(enabled: boolean, seek: (track: HTMLElement, clientX: number) => void) {
  const watchPinch = usePinchCancel()
  const drag = useRef<{ id: number; x: number; y: number; pending: boolean } | null>(null)
  const cancel = ({ pointerId }: ReactPointerEvent) => {
    if (drag.current?.id === pointerId) drag.current = null
  }
  return {
    onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
      if (!enabled || event.button !== 0 || event.isPrimary === false) return
      const { pointerId: id, currentTarget, clientX: x, clientY: y, pointerType } = event
      const pending = pointerType === 'touch'
      drag.current = { id, x, y, pending }
      watchPinch(event, () => { drag.current = null })
      captureSwipe(currentTarget, id)
      if (!pending) seek(currentTarget, x)
    },
    onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
      const held = drag.current
      if (!enabled || held?.id !== event.pointerId) return
      if (held.pending) {
        const dx = Math.abs(event.clientX - held.x)
        const dy = Math.abs(event.clientY - held.y)
        if (Math.max(dx, dy) < 8) return
        if (dy >= dx) return cancel(event)
        held.pending = false
      }
      seek(event.currentTarget, event.clientX)
    },
    onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
      const held = drag.current
      if (!held || held.id !== event.pointerId) return
      cancel(event)
      if (enabled && held.pending) seek(event.currentTarget, event.clientX)
    },
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
  }
}
