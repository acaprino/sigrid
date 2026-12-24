// The focus ring of every control (R8 of the owner's rules, DESIGN.md "Accessibility"): a 2px outline in the accent as
// text (`--color-ring`, at least 3:1 on every background of every theme). On a control without a border it is 2px
// away from the control. On a field, which has a border of its own, it sits on that border (`FOCUS_FIELD`): 2px away
// the two read as a double frame (the owner, 2026-11-23, on the quick field of the to-do app). It stays within the
// field's box: a field often fills a region that scrolls, which would cut a ring that goes past the edge, and leave it
// 2px thick on one side and 1px on the others. `outline-hidden`
// keeps a transparent outline for Windows forced colours, where theme.css draws the system's own.

/** Keyboard focus on the control itself. */
export const FOCUS_RING = 'outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

/**
 * For controls or regions that meet a clipping edge: the ring sits inside so it stays visible, including in forced colors.
 */
export const FOCUS_RING_INSET = 'outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:[--sigrid-focus-offset:-2px]'

/**
 * Keyboard focus on a colour swatch, whose selection is already a ring 2px away from it (`SWATCH_CHOSEN`,
 * `radio-group.tsx`): the outline goes 6px away, outside that ring, so a swatch chosen and in focus shows both and
 * never one on top of the other (an approved exception to the 2px offset).
 */
export const FOCUS_RING_SWATCH = 'outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-ring'

/**
 * Keyboard focus on a field (a text box, a select, a date): a crisp 2px accent ring that covers the border (R8),
 * avoiding double frames while keeping >= 3:1 edge clarity, borderless soft/quiet field support, and forced-colors
 * Highlight outlines in `theme.css`.
 */
export const FOCUS_FIELD = 'outline-hidden focus-visible:border-ring focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:[--sigrid-focus-offset:-2px]'

/** The same for a field made of several parts (labels, formatted text): the ring is on the border of the whole field. */
export const FOCUS_WITHIN_FIELD = 'outline-hidden focus-within:border-ring focus-within:outline-solid focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring focus-within:[--sigrid-focus-offset:-2px]'

/**
 * The same for a field whose text box sits among parts of its own (`InputGroup`): the ring is on the border of the
 * whole field while the keyboard focus is in the text, and not while it is on one of its buttons (which has its own).
 */
export const FOCUS_FIELD_HAS_INPUT = 'outline-hidden has-[input:focus-visible]:border-ring has-[input:focus-visible]:outline-solid has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-2 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:[--sigrid-focus-offset:-2px]'

/** The same for a field whose text box is a `<textarea>` among parts of its own (`PromptInput`). */
export const FOCUS_FIELD_HAS_TEXTAREA = 'outline-hidden has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:outline-solid has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:-outline-offset-2 has-[textarea:focus-visible]:outline-ring has-[textarea:focus-visible]:[--sigrid-focus-offset:-2px]'
