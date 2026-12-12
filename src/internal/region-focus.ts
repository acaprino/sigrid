// The same F6 round for a frame and a standalone workspace. Try the current control before the rest.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex], [contenteditable=""], [contenteditable="true"]'
// An open surface that is not a region of the round keeps F6 (a menu, a list of options, a dialog other than the inspector).
export const SURFACES = '[role="dialog"]:not([data-inspector-form]), [role="alertdialog"], [role="menu"], [role="listbox"], [data-slot="date-field-content"][data-state="open"]'
export const visible = (el: Element) => el.closest("[hidden], [inert], [aria-hidden=\"true\"]") === null
const takes = (el: HTMLElement) => el.tabIndex >= 0 && visible(el) && !el.matches(":disabled")

/** Where the focus may land in a region, in order: the place the user is in, the things that take the focus, the region itself if it takes it. */
function entriesOf(region: HTMLElement): HTMLElement[] {
  const current = Array.from(region.querySelectorAll<HTMLElement>('[aria-current="page"], [aria-current="true"]')).filter(takes)
  const focusable = Array.from(region.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(takes)
  return [...current, ...focusable, ...(region.hasAttribute("tabindex") ? [region] : [])]
}

export function cycleRegions(found: readonly (HTMLElement | null)[], doc: Document, event: KeyboardEvent) {
  const active = doc.activeElement
  const step = event.shiftKey ? -1 : 1
  let at = -1
  found.forEach((region, index) => {
    if (active && region?.contains(active)) at = index
  })
  const from = at === -1 ? (step === 1 ? -1 : 0) : at
  for (let k = 1; k <= found.length; k += 1) {
    const region = found[(((from + step * k) % found.length) + found.length) % found.length]
    if (!region || !visible(region)) continue
    // The first place that really takes the focus: one hidden by a style does not, and the next is tried.
    for (const entry of entriesOf(region)) {
      entry.focus()
      if (doc.activeElement !== entry) continue
      // Answered here and no further: an app's command on F6 does not run too.
      event.preventDefault()
      event.stopPropagation()
      return
    }
  }
}
