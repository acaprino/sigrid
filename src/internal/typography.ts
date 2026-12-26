// Adapt to the rendered lines, including a late font, a resized pane and enlarged text.
// React 19 ref cleanups detach the observers when a title or a truncated value goes away.
let headings: ResizeObserver | undefined
let pending: Map<Element, boolean> | undefined

/** Keep the scale's compact rhythm for one or two lines. Measure against the current
 * line height so the same test works when a long title becomes short again. */
export function watchHeading(node: HTMLElement | null) {
  if (!node || typeof ResizeObserver === 'undefined') return
  headings ??= new ResizeObserver(entries => {
    const changes = pending ??= new Map()
    const queued = changes.size > 0
    for (const { target, contentRect } of entries) {
      changes.delete(target)
      if (!contentRect.height) continue
      const style = getComputedStyle(target)
      const line = parseFloat(style.lineHeight)
      const adjusted = target.hasAttribute('data-long-heading')
      const long = line > 0 && contentRect.height > 2.5 * line
      if (long !== adjusted && (adjusted || line < 1.4 * parseFloat(style.fontSize))) changes.set(target, long)
    }
    // A leading change resizes the observed box. Apply it outside the resize notification.
    if (!queued && changes.size) requestAnimationFrame(() => {
      for (const [el, long] of changes) if (el.isConnected) el.toggleAttribute('data-long-heading', long)
      changes.clear()
    })
  })
  headings.observe(node)
  return () => {
    headings?.unobserve(node)
    pending?.delete(node)
    node.removeAttribute('data-long-heading')
  }
}

// A control owns its label, focus and press. Never insert a second stop inside it.
// A `Slider` is pressed anywhere on its control, not only on the thumb that has the role.
export const CONTROL = 'button,a[href],label,summary,input,select,textarea,[contenteditable]:not([contenteditable=false]),[role=button],[role=link],[role=menuitem],[role=option],[role=tab],[role=treeitem],[role=checkbox],[role=switch],[role=radio],[role=menuitemcheckbox],[role=menuitemradio],[role=slider],[data-slot=slider-control]'

// A document shares one resize observer and one font listener across long lists.
// Keep the original tabindex only while we have supplied a Tab stop ourselves.
function observeLines(doc: Document) {
  const tabs = new Map<HTMLElement, string | null | undefined>()
  const update = (node: HTMLElement, clipped: boolean) => {
    node.toggleAttribute('data-reveal-text', clipped)
    const tab = node.getAttribute('tabindex')
    if (clipped) {
      if (tab === null || (tab === '-1' && node.dataset.slot === 'page-head-title')) {
        tabs.set(node, tab)
        node.tabIndex = 0
      }
    } else {
      const previous = tabs.get(node)
      if (previous !== undefined && tab === '0') {
        if (previous === null) node.removeAttribute('tabindex')
        else node.setAttribute('tabindex', previous)
      }
      tabs.set(node, undefined)
    }
  }
  const pending = new Map<HTMLElement, boolean>()
  const resize = new ResizeObserver(entries => {
    // Read every width before changing any Tab stops or styles.
    for (const { target } of entries) {
      const node = target as HTMLElement
      const marked = node.hasAttribute('data-reveal-text')
      const width = node.clientWidth
      const expanded = marked && (node === focused || node === held)
      const clipped = width > 0 && (expanded || node.scrollWidth > width)
      const reveal = clipped && !node.closest(CONTROL) && !node.querySelector(CONTROL) && !node.closest('[aria-hidden=true]')
      if (marked !== reveal) pending.set(node, reveal)
    }
    for (const [node, reveal] of pending) update(node, reveal)
    pending.clear()
  })
  const refresh = (node: HTMLElement) => {
    resize.unobserve(node)
    resize.observe(node)
  }
  const refreshAll = () => tabs.forEach((_, node) => refresh(node))
  doc.fonts?.addEventListener('loadingdone', refreshAll)

  // Blur between mouse down and up (including a tap) must not move the next
  // target before release. Keyboard and programmatic focus still fold at once.
  let focused: HTMLElement | null = null
  let held: HTMLElement | null = null
  let press: AbortController | undefined
  const release = () => {
    press?.abort()
    press = undefined
    if (held) {
      held.removeAttribute('data-reveal-press')
      refresh(held)
      held = null
    }
  }
  const hold = (event: MouseEvent) => {
    if (held || !focused || event.button !== 0 || !focused.hasAttribute('data-reveal-text') || event.composedPath().includes(focused)) return
    held = focused
    held.setAttribute('data-reveal-press', '')
    press = new AbortController()
    const options = { capture: true, signal: press.signal }
    const win = doc.defaultView
    win?.addEventListener('mouseup', release, options)
    win?.addEventListener('pointercancel', release, options)
    win?.addEventListener('dragstart', release, options)
    // A release over another window can be missed. Never carry it into the next input.
    win?.addEventListener('mousedown', release, options)
    win?.addEventListener('keydown', release, options)
    win?.addEventListener('blur', release, { signal: press.signal })
  }
  const trackFocus = (node: HTMLElement) => {
    focused = node
    doc.addEventListener('mousedown', hold, true)
  }
  const focus = (event: FocusEvent) => trackFocus(event.currentTarget as HTMLElement)
  const blur = () => {
    doc.removeEventListener('mousedown', hold, true)
    if (focused && focused !== held) refresh(focused)
    focused = null
  }
  return (node: HTMLElement) => {
    tabs.set(node, undefined)
    resize.observe(node)
    // Content and link targets can change without resizing the one-line box.
    const changes = new MutationObserver(() => refresh(node))
    changes.observe(node, {
      characterData: true, childList: true, subtree: true,
      attributeFilter: ['href', 'role', 'contenteditable', 'aria-hidden'],
    })
    node.addEventListener('focus', focus)
    node.addEventListener('blur', blur)
    if (node.matches(':focus')) trackFocus(node)
    return () => {
      if (held === node) release()
      if (focused === node) blur()
      changes.disconnect()
      resize.unobserve(node)
      node.removeEventListener('focus', focus)
      node.removeEventListener('blur', blur)
      if (node.hasAttribute('data-reveal-text')) update(node, false)
      tabs.delete(node)
      if (!tabs.size) {
        doc.fonts?.removeEventListener('loadingdone', refreshAll)
        lines?.delete(doc)
      }
    }
  }
}

let lines: WeakMap<Document, ReturnType<typeof observeLines>> | undefined

/** Only clipped, standalone text needs a Tab stop. Focus (also from a tap) unwraps
 * the original text so it remains selectable, without a second accessible copy. */
export function watchEllipsis(node: HTMLElement | null) {
  if (!node || typeof ResizeObserver === 'undefined' || node.parentElement?.closest(CONTROL)) return
  const doc = node.ownerDocument
  lines ??= new WeakMap()
  let observe = lines.get(doc)
  if (!observe) {
    observe = observeLines(doc)
    lines.set(doc, observe)
  }
  return observe(node)
}
