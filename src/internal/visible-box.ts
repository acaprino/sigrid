// Measures a box only when it is on screen and inside its scroll or clipping ancestors.
export function visibleBox(element: HTMLElement, fullyVisible = false): DOMRect | null {
  const view = element.ownerDocument.defaultView
  if (!view || !element.isConnected) return null
  const visible = element.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })
  if (visible === false) return null
  const box = element.getBoundingClientRect()
  if (box.width <= 0 || box.height <= 0 || view.getComputedStyle(element).visibility === 'hidden') return null
  let left = Math.max(box.left, 0)
  let top = Math.max(box.top, 0)
  let right = Math.min(box.right, view.innerWidth)
  let bottom = Math.min(box.bottom, view.innerHeight)

  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const style = view.getComputedStyle(parent)
    const clipX = style.overflowX && style.overflowX !== 'visible'
    const clipY = style.overflowY && style.overflowY !== 'visible'
    if (!clipX && !clipY) continue
    const bounds = parent.getBoundingClientRect()
    if (clipX) {
      left = Math.max(left, bounds.left)
      right = Math.min(right, bounds.right)
    }
    if (clipY) {
      top = Math.max(top, bounds.top)
      bottom = Math.min(bottom, bounds.bottom)
    }
  }
  if (left >= right || top >= bottom) return null
  if (fullyVisible && (left !== box.left || top !== box.top || right !== box.right || bottom !== box.bottom)) return null
  return box
}
