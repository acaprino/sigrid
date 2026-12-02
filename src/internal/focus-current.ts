// Where the focus goes back to after a view changes or a dialog closes: the content of the frame, or the row a list,
// a tree or a table holds as its own (the one Tab reaches: its roving stop). An app never looks for these by their
// attributes; it calls one of these with the region it means.

/** What a list, a tree, a table or a grid of rows marks as the one row Tab reaches, or the chosen one. */
const CURRENT = '[role="treeitem"][tabindex="0"], [role="treeitem"][aria-selected="true"], [data-slot="table-row"][tabindex="0"], [role="row"][tabindex="0"], [role="option"][tabindex="0"], [role="option"][aria-selected="true"], [aria-current="true"][tabindex], [data-slot="item-row"][tabindex="0"]'

/** The frame's content (`AppShell`'s main region), or null outside a frame. */
const content = (): HTMLElement | null => (typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-slot="app-shell-content"]'))

/**
 * Puts the focus on the row `region` holds as current (a `Tree`, a `DataTable`, a list of rows): the one Tab reaches,
 * else the chosen one. Returns whether there was one. `region` is the element of the list, or one around it; absent,
 * the frame's content, where the list of a view is.
 */
export function focusCurrent(region?: Element | null): boolean {
  const within = region === undefined ? content() : region
  const row = within?.querySelector<HTMLElement>(CURRENT) ?? null
  if (!row) return false
  row.focus({ preventScroll: false })
  return true
}

/** Puts the focus on the content of the frame (`AppShell`'s main region), without scrolling it. Returns whether there was one. */
export function focusContent(): boolean {
  const main = content()
  if (!main) return false
  main.focus({ preventScroll: true })
  return true
}
