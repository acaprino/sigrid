# Primitive showcase review

The review covers the 21 entries under Primitives, their catalog tiles, the primary live examples and the expanded variants. It also covers the shared controls where a problem was reproducible in the toolkit itself.

## Confirmed findings and fixes

| Priority | Surface | Reproduction and correction |
|---|---|---|
| High | Switch, radio and slider | Edge's forced-colors emulation painted several adjacent parts with the same Canvas color. The controls now use the operating system's foreground, highlight and disabled colors. The switch thumb and selected radio indicator measured 21:1 on the tested palette and the filled slider range measured 15.13:1 against its track. Selected tabs and toggle items also gain an underline in this mode. |
| High | Sheet and editable demos | Saving a changed file title and reopening Details returned the original title. The sheet now applies saved edits and discards canceled edits. The button example applies the workspace name it confirms. The menu example sorts and filters its file list, and the placeholder select keeps its own selected value. |
| Medium | Returning to the catalog | Browser Back after opening the last tile on a phone returned to the chapter heading thousands of pixels above the tile. The showcase now restores the catalog pane's scroll position and keyboard focus to the originating link. Forward navigation and fresh deep links were checked independently. |
| Medium | Small previews | At 320 px the settings column left a 200 px preview scroller. The toggle group extended past its edge, tabs crowded together and the Progress footer broke onto two lines. Settings now sit below the preview on narrow canvases. Tabs scroll within their strip, the raised sample has room for its shadow, and Progress uses one layer of internal padding. |
| Medium | Catalog fidelity and reading order | The shortcut tile overrode the theme's key style, the slider tile showed a different setting from the detail, and mixed-direction numeric units could reverse in RTL. The tiles now use the actual theme, sample and isolated numeric text. The shortcut detail explains its touch-only presentation and omits the empty keyboard variants on a phone. |
| Low | Sample content | The file layout now has a working filter with a count and an empty result. The loading example gives file titles a full line and groups author and time together. The measured height difference between its loaded list and its placeholders was 0 px at 320 and 1440 px. Long catalog navigation links wrap within their available space. |

## Browser checks

- Opened every primitive detail at 320, 390, 768 and 1440 CSS pixels. Expanded variants where present and checked section overflow, headings, duplicate visible IDs and runtime errors. The matrix included light and dark themes, RTL document direction, touch input and reduced motion.
- Exercised 63 tile-to-detail-to-Back paths across desktop keyboard, phone touch and narrow RTL touch profiles. Checked that the tile link receives focus and the interactive-looking miniature stays outside the tab order.
- Tested keyboard selection, adjustment and Escape, including focus restoration for overlays. Checked the Motion and Sound settings at all four widths. The progress range's computed transition duration was zero with reduced motion enabled.
- Inspected rendered examples and checked the filter's matching, empty and reset states. Tables and tab strips can scroll horizontally within their own controls. The layout page deliberately demonstrates ellipsis on long file paths.
- Toolkit and showcase builds, TypeScript checks and design checks passed. The full test run passed 3,727 of 3,728 tests. The remaining assertion checked pasted chips after a fixed delay. It passed in isolation and again after replacing the delay with a wait for the expected chip list. The final targeted run passed all 63 tests across chips, pickers and progress.

## Limits

The browser evidence comes from headless Edge. Physical iOS, Android and Tauri webviews, actual OS contrast palettes and screen-reader speech were outside this run. The theme's standard field outline measured 1.35:1 on the light surface and 1.31:1 on the dark surface. Sigrid specifies the stronger control-border treatment for themes that require a 3:1 boundary. This remains a theme consideration when that boundary is needed to identify an input.
