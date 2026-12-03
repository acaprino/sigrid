// Targets that keep their own horizontal gesture inside a page navigation surface.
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
