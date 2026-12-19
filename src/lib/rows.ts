// What every list of the toolkit shares, so a menu, a select, a combo box, a navigation, a list of things and a tree
// speak one language. Tailwind reads the classes as they are written here, so a class with a variant (`hover:`,
// `data-highlighted:`) is a constant of its own, not a prefix added at run time.

/**
 * A row under the pointer, or reached with the arrows: a share of the selection tint and the strongest text. It reads
 * as "about to be chosen", a step below the chosen row, which has the whole tint. The same on the page and on a raised
 * card. (On the sidebar the tint is the sidebar's own: `nav-list.tsx`.)
 */
export const ROW_HIGHLIGHT = 'bg-selected/60 text-ink'

/** `ROW_HIGHLIGHT` under the pointer and full selection wash on touchdown (`ItemRow`, `Tree`, a table's row). */
export const ROW_HOVER = 'hover:bg-selected/60 hover:text-ink active:bg-selected active:text-selected-ink'

/** Reserve the targets. Only a fine pointer with hover hides secondary actions. A menu keeps its trigger visible. */
export const ROW_CONTEXT_ACTIONS = 'pointer-fine:opacity-0 pointer-fine:group-hover/row-actions:opacity-100 pointer-fine:group-focus-within/row-actions:opacity-100 pointer-fine:has-[[aria-expanded=true]]:opacity-100 any-pointer-coarse:opacity-100'

/**
 * `ROW_HOVER` for a row of a list whose hover is one background that follows the pointer (`HoverFollow`, with motion
 * on): the row keeps the stronger text, leaves hover fill to that background, and still answers instantly on touchdown.
 */
export const ROW_HOVER_FOLLOWED = 'hover:text-ink active:bg-selected active:text-selected-ink'

/** The fill of `ROW_HIGHLIGHT` alone: what the background that follows the pointer is made of (`HoverFollow`). */
export const ROW_HIGHLIGHT_FILL = 'bg-selected/60'

/**
 * `ROW_HIGHLIGHT` on the row the primitive marks `data-highlighted` (Base UI's menu and select, Ark's combo box): the
 * one under the pointer or reached with the arrows, while the focus stays in the list or in the text box.
 */
export const ROW_HIGHLIGHTED = 'data-highlighted:bg-selected/60 data-highlighted:text-ink'

/** `ROW_HIGHLIGHT` on the row whose own list is open beside it (a menu's row with a submenu). */
export const ROW_POPUP_OPEN = 'data-popup-open:bg-selected/60 data-popup-open:text-ink'

/**
 * The list that floats under a field (a select, a combo box, the suggestions of the labels field): the popover card
 * with l2 corners and the md elevation in place of a border (R4), 4px of padding, 2px between the rows, 14px text, and
 * at most 320px tall before it scrolls. A menu is the same card with l3 corners (`dropdown-menu.tsx`).
 */
export const LIST_CARD = 'relative flex max-h-[min(--spacing(80),var(--available-height,--spacing(80)))] max-w-(--available-width) flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-md bg-popover p-1 text-sm text-popover-foreground shadow-md outline-none'

/**
 * A row of that list: a row tall (44px with a finger, `--row-height`), the density's padding above and below, 8px at
 * the sides, l1 corners, the highlight of every list, and a row that is off fades and takes no pointer. A menu's row
 * is the same with l2 corners.
 */
export const LIST_ROW = `relative flex min-h-(--row-height) cursor-default items-center gap-2 rounded-sm px-2 py-(--row-pad) text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 active:bg-selected active:text-selected-ink data-highlighted:active:bg-selected data-highlighted:active:text-selected-ink ${ROW_HIGHLIGHTED}`

/**
 * The chosen row of a list of things (R1), for a row that says it with `aria-current="true"` (`ItemRow`, `Tree`): the
 * whole selection tint, its ink, and a short bar in the accent at its start, 16px tall, 3px wide, round, centred on the
 * row. The row is `relative`, so the bar sits on its edge. (A navigation says `aria-current="page"`, in two tones: `NavItem`
 * draws the same bar in its own classes.)
 */
export const ROW_CHOSEN =
  "aria-[current=true]:bg-selected aria-[current=true]:text-selected-ink aria-[current=true]:before:absolute aria-[current=true]:before:top-1/2 aria-[current=true]:before:start-0 aria-[current=true]:before:h-3.5 aria-[current=true]:before:w-0.5 aria-[current=true]:before:-translate-y-1/2 aria-[current=true]:before:rounded-full aria-[current=true]:before:bg-place-mark aria-[current=true]:before:content-['']"

/**
 * The heading of a group of rows (in a menu, a select, the sidebar, a section of files): a 12px medium overline in
 * the muted ink, in capitals with calm tracking: the `label` typographic role, which the theme's type scale tunes. Small and quiet, so the rows under it stay what the eye lands on.
 */
export const GROUP_LABEL = 'type-label'

/**
 * On a phone (`max-md` with a coarse pointer), picker popups (`Select`, `SearchableSelect`, `DateField`) dock as a
 * bottom sheet with the shared dim surface (`BACKDROP`, `bg-drop/40`). Tapping the dim surface hits the positioner
 * outside the content and dismisses the sheet. The positioner takes pointer events itself: inside a modal `Sheet` or
 * `Dialog` Zag sets `pointer-events: none` on the body and `auto` only on the layers, so without it the tap on the dim
 * surface went through to the control of the window underneath. Desktop (`pointer: fine` or `>= md`) keeps anchored
 * positioning.
 */
export const PHONE_SHEET_POSITIONER =
  "max-md:pointer-coarse:fixed! max-md:pointer-coarse:inset-x-0! max-md:pointer-coarse:top-auto! max-md:pointer-coarse:bottom-0! max-md:pointer-coarse:w-full! max-md:pointer-coarse:min-w-0! max-md:pointer-coarse:max-w-full! max-md:pointer-coarse:transform-none! max-md:pointer-coarse:pointer-events-auto max-md:pointer-coarse:before:fixed max-md:pointer-coarse:before:inset-0 max-md:pointer-coarse:before:-z-10 max-md:pointer-coarse:before:bg-drop/40 max-md:pointer-coarse:before:content-['']"

// design-check-ignore-next-line dimension-value: 85% of host-measured --app-height, matching bottom Sheet height cap
export const PHONE_SHEET_SURFACE =
  'max-md:pointer-coarse:max-h-[calc(var(--app-height)*0.85)] max-md:pointer-coarse:w-full! max-md:pointer-coarse:max-w-full! max-md:pointer-coarse:min-w-0! max-md:pointer-coarse:overflow-x-hidden max-md:pointer-coarse:rounded-t-lg max-md:pointer-coarse:rounded-b-none max-md:pointer-coarse:shadow-lg max-md:pointer-coarse:pb-(--safe-area-max-inset-bottom)'
