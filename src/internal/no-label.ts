// The name an open list or a menu's group gives itself. Ark points `aria-labelledby` at its own label part, which Sigrid
// does not draw there: the reference names nothing.

/**
 * `aria-labelledby={NO_OWN_LABEL}` on an Ark part leaves the reference out, so that the part's `aria-label` is its name.
 * It is `null` in truth: Ark's merge of the props keeps its own value when it is given `undefined`.
 */
export const NO_OWN_LABEL = null as unknown as undefined
