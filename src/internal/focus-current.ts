// Where the focus goes back to after a view changes or a dialog closes: the content of the frame, or the row a list,
// a tree or a table holds as its own (the one Tab reaches: its roving stop); and where it goes when a form is refused:
// its first field in error. An app never looks for these by their attributes; it calls one of these with the region it
// means.

/**
 * What a list, a tree, a table or a grid of rows marks as the one row Tab reaches, or the chosen one. A row of an
 * `ItemList` is a button or a link of its own (`item-row`), or holds one beside its control and its actions
 * (`item-row-button`): the chosen one says so with `aria-current`.
 */
const CURRENT = '[role="treeitem"][tabindex="0"], [role="treeitem"][aria-selected="true"], [data-slot="table-row"][tabindex="0"], [role="row"][tabindex="0"], [role="option"][tabindex="0"], [role="option"][aria-selected="true"], [aria-current="true"][tabindex], [data-slot="item-row"][tabindex="0"], [data-slot="item-row"][aria-current="true"]:is(button, a[href]), [data-slot="item-row-button"][aria-current="true"]'
/** The press of a row of an `ItemList`, where every row is a stop of Tab: with none chosen, the first one is current. */
const ITEM_ROW = '[data-slot="item-row"]:is(button, a[href]), [data-slot="item-row-button"]'

/** The frame's content (`AppShell`'s main region), or null outside a frame. */
const content = (): HTMLElement | null => (typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-slot="app-shell-content"]'))

/** The first element under `within` that matches `selector` and can take the focus: not disabled, not in a row on its way out (`inert`). */
const first = (within: Element, selector: string): HTMLElement | null => {
  for (const element of within.querySelectorAll<HTMLElement>(selector)) {
    if (!element.matches(':disabled') && element.closest('[inert]') === null) return element
  }
  return null
}

/**
 * Puts the focus on the row `region` holds as current (a `Tree`, a `DataTable`, an `ItemList`, a list of rows): the one
 * Tab reaches, else the chosen one; in an `ItemList`, whose rows are all reached by Tab, the chosen row, else the first.
 * Call it once the list is drawn again (after a row left it, the frame after). Returns whether there was one. `region`
 * is the element of the list, or one around it; absent, the frame's content, where the list of a view is.
 */
export function focusCurrent(region?: Element | null): boolean {
  const within = region === undefined ? content() : region
  if (!within) return false
  const row = first(within, CURRENT) ?? first(within, ITEM_ROW)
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

/** The dialog on top, the last one opened (`Dialog`, `ConfirmDialog`, a `Sheet`), or null when none is open. */
const topDialog = (): HTMLElement | null => {
  if (typeof document === 'undefined') return null
  const open = document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')
  return open.length ? open[open.length - 1]! : null
}

/**
 * Puts the focus on the first field in error under `region`: the first control a `FormField` with an `error` marks
 * invalid (`aria-invalid`), in the order of the page. Call it once the errors are drawn (the frame after they are set),
 * so that the person lands on what to fix and hears its error. Returns whether there was one. `region` is the form, or
 * one element around it; absent, the dialog on top, or else the frame's content.
 */
export function focusInvalid(region?: Element | null): boolean {
  const within = region === undefined ? (topDialog() ?? content()) : region
  const field = within?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? null
  if (!field) return false
  const control = field.matches('[role="radiogroup"]')
    ? field.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')
    : null
  const target = control ?? field
  target.focus()
  return true
}
