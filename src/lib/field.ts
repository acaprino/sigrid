// What every field of the toolkit shares, so a text box, a select, a combo box, a date, the labels field and the
// formatted text look and answer alike. `Input` is the baseline outline field; the others take
// these parts and add what is their own. The focus ring is in `focus.ts` (`FOCUS_FIELD` and its forms). Tailwind reads
// the classes as they are written here, so a part with a variant is a constant of its own, in each form it is used.

/** Visual weight of a field or picker: `outline` (3:1 border), `soft` (light borderless fill), or `quiet` (borderless transparent). */
export type FieldVariant = 'outline' | 'soft' | 'quiet'

/**
 * An outline field has l2 corners, a raised surface, and the 3:1 control border that identifies the input area. It
 * states the ink that reads on that surface: a field in a region with an ink of its own (a sidebar darker than the
 * page) would otherwise write that region's pale text on its own light ground.
 */
export const FIELD_SURFACE = 'rounded-md border border-input bg-raised text-ink'

/**
 * Light borderless fill (`variant="soft"`): uses the toolkit's quiet fill (`bg-ink/6`, 6% ink over any surface) with a
 * transparent 1px border (preserves exact height and forced-colors edge), deepens gently on hover, lifts to `bg-raised`
 * when focused or open, and shows the destructive border when invalid.
 */
export const FIELD_SOFT =
  'rounded-md border border-transparent bg-ink/6 not-aria-invalid:hover:bg-ink/9 focus:bg-raised data-[state=open]:bg-raised aria-invalid:border-destructive'

/** The same light borderless fill for multi-part fields (`ChipsInput`) using `data-invalid` and `data-disabled`. */
export const FIELD_SOFT_DATA =
  'rounded-md border border-transparent bg-ink/6 not-data-invalid:not-data-disabled:hover:bg-ink/9 focus-within:bg-raised data-invalid:border-destructive'

/** The height of a one-line field: the density token on desktop, at least 44px for touch. */
export const FIELD_HEIGHT = 'h-(--control-md) pointer-coarse:min-h-11'

/** The compact height of a one-line text field (a small combobox): `--control-sm` on desktop, at least 44px for touch. */
export const FIELD_HEIGHT_SM = 'h-(--control-sm) pointer-coarse:min-h-11'

/**
 * Surface and hover of a quiet inline field or picker (`variant="quiet"` on `Input`, `Textarea`, `Select`, `DateField`,
 * `SearchableSelect`, `Combobox`, `InputGroup`, and controls inside `FieldRow`): transparent 1px border at rest (keeps
 * the same height and forced-colors outline, unaffected by `controls: 'strong'`), quiet neutral fill under the pointer,
 * and destructive border when invalid.
 */
export const PICKER_QUIET = 'rounded-md border border-transparent bg-transparent not-aria-invalid:hover:bg-ink/6 aria-invalid:border-destructive'

/**
 * The press of a picker's button (`Select`, `SearchableSelect`, `DateField`, `ColorPicker`, `EmojiPicker`), by its
 * surface: one step over that surface's hover, the steps of a `secondary` and a `ghost` `Button`. The second form has
 * the weight of the hover it answers, the first serves an invalid field. A text field has no press, so this stays out
 * of `FIELD_SOFT` and `PICKER_QUIET`.
 */
export const PICKER_PRESS: Record<FieldVariant, string> = {
  outline: 'active:bg-ink/6',
  soft: 'active:bg-ink/14 not-aria-invalid:active:bg-ink/14',
  quiet: 'active:bg-ink/10 not-aria-invalid:active:bg-ink/10',
}

/** The same quiet surface for multi-part fields (`ChipsInput`) using `data-invalid` and `data-disabled`. */
export const PICKER_QUIET_DATA = 'rounded-md border border-transparent bg-transparent not-data-invalid:not-data-disabled:hover:bg-ink/6 data-invalid:border-destructive'

/**
 * The text: 14px on desktop, stepping up to 16px (`pointer-coarse:text-base`) on coarse pointers so iOS WKWebView
 * and Safari never zoom the viewport on focus (Native Test 4) without ever disabling user zoom (WCAG 1.4.4).
 */
export const FIELD_TEXT = 'text-sm pointer-coarse:text-base placeholder:text-muted-foreground'

/**
 * The border takes the stronger muted ink under the pointer and the destructive colour when invalid.
 * For the element that carries `aria-invalid` itself.
 */
export const FIELD_HOVER = 'not-aria-invalid:hover:border-ink/35 aria-invalid:border-destructive'

/**
 * The same for a field made of several parts, which says it is invalid with `data-invalid` on its frame and off with
 * `data-disabled` (an off field does not answer the pointer).
 */
export const FIELD_HOVER_DATA = 'not-data-invalid:not-data-disabled:hover:border-ink/35 data-invalid:border-destructive'

/**
 * A text field that cannot be written in (`readOnly`, or a `Textarea` that is off and still scrolls) keeps its resting
 * look under the pointer, by its surface. The attribute, not `read-only:`, which matches a file or a range input too.
 */
export const FIELD_STILL: Record<FieldVariant, string> = {
  outline: '[&:is([readonly],:disabled)]:not-aria-invalid:hover:border-input',
  soft: '[&:is([readonly],:disabled)]:not-aria-invalid:hover:bg-ink/6',
  quiet: '[&:is([readonly],:disabled)]:not-aria-invalid:hover:bg-transparent',
}

/** Off: half opacity, and no pointer (no hover, no press). For a native control that is `disabled`. */
export const FIELD_OFF = 'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50'

/** The same, written out for a field that the caller's prop turns off (a select's button, whose primitive decides). */
export const FIELD_OFF_NOW = 'pointer-events-none cursor-not-allowed opacity-50'

/**
 * The corners of the quiet field (`FIELD_QUIET`): the one place that says how round it is. Round ends, half its
 * height at every density (the owner, 2026-11-24, after trying it in an app beside 8px and 12px): the one field off
 * the radii of R7, because in a bar the shape is what says «search».
 */
export const FIELD_QUIET_RADIUS = 'rounded-full'

/**
 * A field that does not ask to be looked at, for a search in a bar, where a full frame would weigh as much as the
 * page's own fields: a soft well variant (a clear 1px border, a quiet fill, the ring
 * inside), as a well (the owner's design of 2026-11-24). Laid over the classes of `Input`, each written on the same
 * chain as the one it replaces, so only these are left.
 * - The surface is the toolkit's quiet fill, the ink at 6% over whatever it lies on (darker than the bar in light, a
 *   step apart from it in dark, where a bar is too near black to go darker), in place of a border: the border is
 *   still there, clear, so the field is as tall as every field and Windows' forced colours draw it.
 * - A faint line of shade inside its top edge sets it into the bar: 1px down, 1px soft, the `drop` colour at 7%. It
 *   is not an elevation (R4 keeps those for what is raised), and in dark it is next to nothing, as the drop is there.
 * - In focus the fill gives way to the page and the shade goes: the field is where the user writes, with the ring
 *   of every field (`FOCUS_FIELD`), which follows its round ends.
 * - Under the pointer the light divider shows; invalid, the border is the destructive colour.
 */
export const FIELD_QUIET = `${FIELD_QUIET_RADIUS} border-transparent bg-ink/6 inset-shadow-xs inset-shadow-drop/7 focus:bg-raised focus:inset-shadow-none not-aria-invalid:hover:border-line [&:is([readonly],:disabled)]:not-aria-invalid:hover:border-transparent`

/**
 * Modern inset toolbar well (`variant="inset"` on `SearchField` / `ToolbarSearch`): the same quiet sunken fill and
 * top hairline shadow as `FIELD_QUIET`, keeping the theme's `rounded-md` corners so it matches architectural
 * workspaces and lifts cleanly to `bg-raised` on focus.
 */
export const FIELD_INSET = 'rounded-md border-transparent bg-ink/6 inset-shadow-xs inset-shadow-drop/7 focus:bg-raised focus:inset-shadow-none not-aria-invalid:hover:border-line [&:is([readonly],:disabled)]:not-aria-invalid:hover:border-transparent'
