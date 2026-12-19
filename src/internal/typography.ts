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
const CONTROL = 'button,a[href],label,summary,input,select,textarea,[contenteditable=true],[role=button],[role=link],[role=menuitem],[role=option],[role=tab],[role=treeitem],[role=checkbox],[role=switch],[role=radio],[role=menuitemcheckbox],[role=menuitemradio]'

/** Only clipped, standalone text needs a Tab stop. Focus (also from a tap) unwraps
 * the original text so it remains selectable, without a second accessible copy. */
export function watchEllipsis(node: HTMLElement | null) {
  if (!node || typeof ResizeObserver === 'undefined' || node.closest(CONTROL) || node.closest('[aria-hidden=true]')) return
  // PageHead gives the app a programmatic focus target. While clipped it must also
  // be reachable by keyboard. Respect author-supplied tab order on Text and Heading.
  const initialTab = node.getAttribute('tabindex')
  const ownsTab = initialTab === null || node.dataset.slot === 'page-head-title'
  const restoreTab = () => {
    if (initialTab === null) node.removeAttribute('tabindex')
    else node.setAttribute('tabindex', initialTab)
  }
  const observer = new ResizeObserver(() => {
    if (node.hasAttribute('data-reveal-text') && node.matches(':focus')) return
    const clipped = node.clientWidth > 0 && node.scrollWidth > node.clientWidth && !node.querySelector(CONTROL)
    if (node.hasAttribute('data-reveal-text') === clipped) return
    node.toggleAttribute('data-reveal-text', clipped)
    if (ownsTab) {
      if (clipped) node.tabIndex = 0
      else restoreTab()
    }
  })
  // The text can change width without resizing its one-line box. Ask for a new
  // measurement after such changes, without forcing a layout in the mutation callback.
  const refresh = () => {
    observer.unobserve(node)
    observer.observe(node)
  }
  observer.observe(node)
  const changes = new MutationObserver(refresh)
  changes.observe(node, { characterData: true, childList: true, subtree: true })
  node.ownerDocument.fonts?.addEventListener('loadingdone', refresh)
  node.addEventListener('blur', refresh)
  return () => {
    observer.disconnect()
    changes.disconnect()
    node.ownerDocument.fonts?.removeEventListener('loadingdone', refresh)
    node.removeEventListener('blur', refresh)
    if (ownsTab && node.hasAttribute('data-reveal-text')) restoreTab()
    node.removeAttribute('data-reveal-text')
  }
}
