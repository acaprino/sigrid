# Carbon

Margin uses Carbon for its market panels. Meridian uses it for navigation, search and results.
Import `CARBON_ICONS` from `@acaprino/sigrid/icons-carbon` and pass the pack to `IconProvider` at the app root.

## Drawing contract

Use the 32px SVG from [`@carbon/icons` 11.92.0](https://www.npmjs.com/package/@carbon/icons/v/11.92.0).
The [implementation](../../src/internal/CarbonIcons/index.tsx) retains the original geometry on a `0 0 32 32` grid.
The filled contours use `currentColor` with `stroke="none"` and `data-glyph="fill"`. Keep the original inner
cuts, winding, squared ends and clear space around the drawing. Omit the invisible artboard.
The dedicated `emphasizedCheck` uses the checkmark with a `2 2 28 28` viewBox for optical emphasis.

## Mapping and review

Use the same Carbon set for all 261 meanings and all 18 control glyphs. Prefer a literal match. For meanings
without a dedicated drawing, use the closest Carbon symbol. For example, `cat`, `dog` and `pawPrint` share
`dog-walker`, `egg` uses `fruit-bowl` and `cheese` uses `restaurant`. Pair these with explicit text.
Keep the semantic map and the chrome map complete when extending the pack.

Review `search`, `check`, `arrowRight` and `gripVertical` at 14 and 16px in both schemes. Check the heavier
selection mark, touch scaling and legibility of interior spaces. The [Apache 2.0 licence](../../src/internal/CarbonIcons/LICENSE)
and [attribution](../../THIRD_PARTY.md) travel with the source.
