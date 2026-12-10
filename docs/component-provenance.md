# Component and design provenance

This register maps Sigrid's components, tokens and behaviours to the material they use or were designed from. Each entry identifies the original item and the Sigrid implementation. The [third-party notices](../THIRD_PARTY.md) carry versions and licence notices. The [component inventory](component-inventory.md) records design decisions and deviations.

The register covers the source and Git history available from [`f09a717`](https://github.com/acaprino/sigrid/commit/f09a71707be2a1d8e8f8fa94452476b103031440), with earlier decisions recovered from the suite's ADRs. An exact registry URL can identify a historical item even when the registry no longer serves that revision. Where the source relationship or the old revision remains unverified, the entry says so.

## Code and assets adapted into Sigrid

| Original | Sigrid code | Material retained |
|---|---|---|
| **Kokonut UI**, [Avatar Picker 2.0.0 (IN-02)](https://kokonutui.com/docs/inputs/avatar-picker) by Dorian Baffier, [source](https://kokonutui.com/r/avatar-picker.json) | [`AvatarPicker` and `GeneratedAvatar`](../src/components/avatar-picker.tsx) | Adapted seeded facial geometry, morphs, five variant slots and coin interaction. Sigrid supplies controls, tokens, accessible text and motion preferences. [MIT notice](../THIRD_PARTY.md#kokonut-ui-design-reference). |
| **Kokonut UI**, [Now Playing 2.0.0 (CD-03)](https://kokonutui.com/docs/cards/liquid-glass-card) by Dorian Baffier, [source](https://kokonutui.com/r/liquid-glass-card.json) | [`TurntablePlayer`](../src/assemblies/turntable-player.tsx) · [`turntable-engine`](../src/internal/turntable-engine.ts) | Adapted spinning vinyl platter with inertia/flick scrubbing, pivoting tonearm, geometric label artwork, five-bar value-noise equalizer, live RPM readout, odometer rolling elapsed clock, rubber-band scrubber and previous/play-pause/next transport controls. Sigrid supplies native `<audio>` playback, theme tokens, icons across all packs, focus rings, RTL support, motion preferences, `ThemeDef.material` glass policy (omitting per-card blur/SVG refraction) and English/Italian words. [MIT notice](../THIRD_PARTY.md#kokonut-ui-design-reference). |
| **Kokonut UI**, [AI Voice 2.1.0](https://kokonutui.com/docs/ai/ai-voice) by Dorian Baffier, [source](https://kokonutui.com/r/ai-voice.json) | [`VoiceRecorder`](../src/assemblies/voice-recorder.tsx) · [`useVoiceRecorder`](../src/assemblies/use-voice-recorder.ts) · [`voice-recorder-engine`](../src/internal/voice-recorder-engine.ts) | Adapted stationary morphing control (`idle` → `recording` → `review`), scrolling live waveform, breathing voice halo, condensed review waveform with playhead clip sweep, and discard/send flow with focus return. Sigrid supplies real `MediaRecorder` + `AnalyserNode` + `<audio>` playback, interactive pointer/keyboard seeking, responsive container-measured bar count, an automatic thumb-first compact mobile layout under 400px, theme tokens (omitting blur and CSS gradients), icons across all packs, RTL mirroring, motion preferences, forced-colors support and English/Italian words. [MIT notice](../THIRD_PARTY.md#kokonut-ui-design-reference). |
| **SmoothUI 4.0.0**, `base-nova/empty` ([registry source](https://smoothui.dev/r/base-nova/empty.json), [primitive catalogue](https://smoothui.dev/docs/primitives)) | [`Empty`](../src/components/empty.tsx#L1) | Adapted empty-state structure and the slots `empty`, `empty-icon`, `empty-title`, `empty-description` and `empty-action`. The words, tokens and full-region layout are Sigrid's. |
| **SmoothUI 4.0.0**, `base-nova/toast` ([registry source](https://smoothui.dev/r/base-nova/toast.json), [Toast docs](https://smoothui.dev/docs/primitives/toast)) | [`Toasts`](../src/components/Toasts.tsx#L1) | Adapted notice face with an inverted surface, a row for text, action and close button, and a second row for quick choices. Park supplies the form, Ark the toast machinery and Sigrid the queue layout and movement. |
| **Lucide Icons**, [`lucide-static` 1.88.0](https://www.npmjs.com/package/lucide-static/v/1.88.0) ([upstream repository](https://github.com/lucide-icons/lucide)) | [Lucide icon pack](../src/internal/LucideIcons/index.tsx) · [`@acaprino/sigrid/icons-lucide`](../src/icons-lucide.ts) | Selected 24px outline SVG geometry for all 239 semantic `IconName` meanings and 18 internal chrome glyphs, extracted verbatim from `lucide-static` 1.88.0 (ISC licence, Feather-derived icons under MIT) and rendered with Sigrid's theme stroke through `IconProvider`. |
| **Tabler Icons**, [`@tabler/icons` 3.55.0](https://www.npmjs.com/package/@tabler/icons/v/3.55.0) ([upstream repository](https://github.com/tabler/tabler-icons)) | [Tabler icon pack](../src/internal/TablerIcons/index.tsx) · [`@acaprino/sigrid/icons-tabler`](../src/icons-tabler.ts) | Selected 24px outline SVG geometry for all 239 semantic `IconName` meanings and 18 internal chrome glyphs, extracted verbatim from `tabler-nodes-outline.json` (MIT licence) and rendered with Sigrid's theme stroke through `IconProvider`. |
| **Phosphor Icons**, [`@phosphor-icons/core` 2.1.1](https://www.npmjs.com/package/@phosphor-icons/core/v/2.1.1) ([upstream repository](https://github.com/phosphor-icons/core)) | [Phosphor icon pack](../src/internal/PhosphorIcons/index.tsx) · [`@acaprino/sigrid/icons-phosphor`](../src/icons-phosphor.ts) | Selected 256px regular contour paths (plus bold `check-bold` for `EmphasizedCheck`) for all 239 semantic `IconName` meanings and 18 chrome glyphs, extracted verbatim from `@phosphor-icons/core` 2.1.1 (MIT licence). |
| **Hugeicons Free**, [`@hugeicons/core-free-icons` 4.4.0](https://www.npmjs.com/package/@hugeicons/core-free-icons/v/4.4.0) ([upstream repository](https://github.com/hugeicons/hugeicons-react)) | [Hugeicons pack](../src/internal/HugeiconsIcons/index.tsx) · [`@acaprino/sigrid/icons-hugeicons`](../src/icons-hugeicons.ts) | Selected 24px outline SVG geometry for all 239 semantic `IconName` meanings and 18 chrome glyphs, extracted verbatim from `@hugeicons/core-free-icons` 4.4.0 (MIT licence) and rendered with Sigrid's theme stroke through `IconProvider`. |
| **Remix Icon**, [`remixicon` 4.9.1](https://www.npmjs.com/package/remixicon/v/4.9.1) ([upstream repository](https://github.com/Remix-Design/RemixIcon)) | [Remix icon pack](../src/internal/RemixIcons/index.tsx) · [`@acaprino/sigrid/icons-remix`](../src/icons-remix.ts) | Selected 24px line contour paths (plus `check-fill` for `EmphasizedCheck`) for all 239 semantic `IconName` meanings and 18 chrome glyphs, extracted verbatim from `remixicon` 4.9.1 (Remix Icon License v1.0; UI icon use only, never brand marks). |
| **Instrument Sans v4**, [Instrument Sans](https://github.com/Instrument/instrument-sans) via [Fontsource Variable 5.3.0](https://www.npmjs.com/package/@fontsource-variable/instrument-sans/v/5.3.0) | [Font faces](../src/styles/fonts.css) · [`DEFAULT_FONT`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin WOFF2 files in normal and italic. Sigrid exposes weights 400–600 and sets the default for interface, titles and reading. |
| **IBM Plex Sans 3.201**, [IBM Plex](https://github.com/IBM/plex) via [Fontsource IBM Plex Sans](https://www.npmjs.com/package/@fontsource/ibm-plex-sans) 5.2 | [Font faces](../src/styles/fonts.css) · [bundled WOFF2 files](../src/styles/fonts) | The Latin and extended Latin assets at weights 400, 500 and 600. |
| **Inter 4.001**, [upstream Inter repository](https://github.com/rsms/inter) | [Font faces](../src/styles/fonts.css) · [bundled WOFF2 files](../src/styles/fonts) | Seven WOFF2 files, `inter-0.woff2` to `inter-6.woff2`, used as fallback. The [font notices](../THIRD_PARTY.md#fonts) record the embedded font versions and licences. |
| **Lexend**, [upstream Lexend repository](https://github.com/googlefonts/lexend) via [Fontsource Variable 5.3.1](https://www.npmjs.com/package/@fontsource-variable/lexend/v/5.3.1) | [Font faces](../src/styles/fonts.css) · [`BUNDLED_FONT_IDS`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin variable WOFF2 files (normal, weights 400–600) for ADHD-friendly low-crowding reading (`focus` ambient). |
| **Atkinson Hyperlegible Next**, [upstream repository](https://github.com/googlefonts/atkinson-hyperlegible-next) via [Fontsource Variable 5.3.1](https://www.npmjs.com/package/@fontsource-variable/atkinson-hyperlegible-next/v/5.3.1) | [Font faces](../src/styles/fonts.css) · [`BUNDLED_FONT_IDS`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–600) for high glyph disambiguation (`editorial` ambient). |
| **Nunito**, [upstream Nunito repository](https://github.com/googlefonts/nunito) via [Fontsource Variable 5.3.1](https://www.npmjs.com/package/@fontsource-variable/nunito/v/5.3.1) | [Font faces](../src/styles/fonts.css) · [`BUNDLED_FONT_IDS`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–600) for softer personal interfaces (`warm` ambient). |
| **Source Serif 4**, [upstream Source Serif repository](https://github.com/adobe-fonts/source-serif) via [Fontsource Variable 5.3.2](https://www.npmjs.com/package/@fontsource-variable/source-serif-4/v/5.3.2) | [Font faces](../src/styles/fonts.css) · [`BUNDLED_FONT_IDS`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–600) for editorial headings and long-form reading (`editorial` ambient). |
| **Exo 2**, [upstream Exo 2 repository](https://github.com/googlefonts/Exo-2.0) via [Fontsource Variable 5.3.1](https://www.npmjs.com/package/@fontsource-variable/exo-2/v/5.3.1) | [Font faces](../src/styles/fonts.css) · [`BUNDLED_FONT_IDS`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–600) for futuristic HUD body text (`neotokyo` ambient). |
| **Chakra Petch**, [upstream Chakra Petch repository](https://github.com/m4rc1e/Chakra-Petch) via [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource/chakra-petch/v/5.3.1) | [Font faces](../src/styles/fonts.css) · [`BUNDLED_FONT_IDS`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin static WOFF2 files (normal and italic, weights 400, 500 and 600) for chamfered futuristic HUD headings (`neotokyo` ambient). |
| **JetBrains Mono**, [upstream JetBrains Mono repository](https://github.com/JetBrains/JetBrainsMono) via [Fontsource Variable 5.3.1](https://www.npmjs.com/package/@fontsource-variable/jetbrains-mono/v/5.3.1) | [Font faces](../src/styles/fonts.css) · [`BUNDLED_FONT_IDS`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin variable WOFF2 files (normal, weights 400–600) for monospace code and telemetry figures (`neotokyo` and `desk` ambients). |
| **Figtree**, [upstream Figtree repository](https://github.com/erikdkennedy/figtree) via [Fontsource Variable 5.2.10](https://www.npmjs.com/package/@fontsource-variable/figtree/v/5.2.10) | [Font faces](../src/styles/fonts.css) · [`BUNDLED_FONT_IDS`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–600) for clean geometric UI copy, titles and tabular figures (`kinetic` ambient). |
| **Archivo**, [upstream Archivo repository](https://github.com/Omnibus-Type/Archivo) via [Fontsource Variable 5.3.0](https://www.npmjs.com/package/@fontsource-variable/archivo/v/5.3.0) | [Font faces](../src/styles/fonts.css) · [`BUNDLED_FONT_IDS`](../src/theme-catalog.ts) | Bundled unmodified Latin and extended Latin variable weight+width WOFF2 files (normal, weights 400–600, stretch 62%–125%) for optional extended athletic display titles and numeric figures (`applyHeadingFont` / `applyNumericFont`). |

### Icon packs provenance

Sigrid ships eight official icon packs (zero runtime dependencies): `DREAMDIVER_ICONS` is the built-in default exported
from `@acaprino/sigrid` (and re-exported from `@acaprino/sigrid/icons-dreamdiver`), and seven optional subpath entries
supply additional packs for `IconProvider` with zero bundle cost for apps staying on `DREAMDIVER_ICONS`. Each pack is
self-contained and maps all 261 semantic `IconName` meanings and all 18 `ChromeGlyphName` drawings natively from its
own set (**no cross-pack fallback axiom**: choosing pack X always renders X — when an upstream dataset lacks a literal
match for a meaning, it maps to the semantically or graphically closest glyph from that same upstream set rather than
falling back to `DREAMDIVER_ICONS`). Technical specification sheets and
authoring guidelines live in [docs/icons/README.md](icons/README.md).

#### Sigrid original packs

Three packs are original Sigrid artwork created specifically for the toolkit (266 original 24px vector drawings each on
the `2..22` live grid, with no third-party assets or licences):

- `@acaprino/sigrid` / [`@acaprino/sigrid/icons-dreamdiver`](../src/icons-dreamdiver.ts) (`DREAMDIVER_ICONS`, Dreamdiver, built-in default) — quiet editorial & poetic focus drawings with crisp `butt` terminals, calm `round` joins (`data-glyph-cap="butt"`), and unbloated focal dots (`stroke="none"`).
- [`@acaprino/sigrid/icons-neotokyo`](../src/icons-neotokyo.ts) (`NEOTOKYO_ICONS`, Neo-Tokyo) — technical HUD reticle, chamfered octagon, and bracket drawings with sharp `butt`/`miter` edges (`data-glyph-sharp`).
- [`@acaprino/sigrid/icons-xiox`](../src/icons-xiox.ts) (`XIOX_ICONS`, Xiox) — quiet editorial solid silhouettes carved with `evenodd` negative-space incisions.

#### Shadcn-aligned upstream packs

Five packs extract geometry verbatim from their pinned upstream packages (covering all 261 `IconName` + 18 `ChromeGlyphName` slots with zero cross-pack fallback; where an upstream dataset has no literal match, the closest semantic or graphic icon from that same package is used):

- [`@acaprino/sigrid/icons-lucide`](../src/icons-lucide.ts) (`LUCIDE_ICONS`) — 259 drawings from `lucide-static` 1.88.0 (ISC + Feather MIT; closest-match mappings: `bread` → `croissant`, `queue` → `list-end`).
- [`@acaprino/sigrid/icons-tabler`](../src/icons-tabler.ts) (`TABLER_ICONS`) — 260 drawings from `@tabler/icons` 3.55.0 (MIT).
- [`@acaprino/sigrid/icons-phosphor`](../src/icons-phosphor.ts) (`PHOSPHOR_ICONS`) — 259 drawings (`regular` + `bold/check-bold`) from `@phosphor-icons/core` 2.1.1 (MIT; closest-match mappings: `candlestick` → `faders`, `feature` → `squares-four`).
- [`@acaprino/sigrid/icons-hugeicons`](../src/icons-hugeicons.ts) (`HUGEICONS`) — 260 drawings from `@hugeicons/core-free-icons` 4.4.0 (MIT; closest-match mapping: `queue` → `GalleryHorizontalEnd`).
- [`@acaprino/sigrid/icons-remix`](../src/icons-remix.ts) (`REMIX_ICONS`) — 256 drawings (`line` + `check-fill`) from `remixicon` 4.9.1 (Remix Icon License v1.0; closest-match mappings include `grains` → `plant-line`, `cheese` → `cookie-line`, `egg` → `bowl-line`, `queue` → `order-play-line`, `feature` → `apps-2-add-line`).

See the [icon licence notices](../THIRD_PARTY.md#icons).

## Control recipes and headless implementation

[Park UI](https://park-ui.com/) supplied visual recipe values at [commit `102769cc91a9d36753dbc5893c74b7954b495efe`][park-commit]. Sigrid translated the values into Tailwind classes on its own tokens. [Ark UI React 5.39.3](https://www.npmjs.com/package/@ark-ui/react/v/5.39.3) supplies behaviour through the modules listed below and uses [Zag.js](https://zagjs.com/) state machines. The [Ark import table](../THIRD_PARTY.md#ark-ui) records exact module specifiers. An em dash marks a layer with no source recorded in that column.

| Sigrid component or module | Park UI recipe at the recorded commit | Ark UI module or other headless source |
|---|---|---|
| [`AttachmentsSection`](../src/assemblies/Attachments.tsx) | [File Upload][park-upload] | [File Upload][ark-upload] |
| [`Avatar`](../src/primitives/avatar.tsx) | [Avatar][park-avatar] | [Avatar][ark-avatar] |
| [`Badge`](../src/primitives/badge.tsx) | [Badge][park-badge] | [Factory][ark-factory] |
| [`Button`](../src/primitives/button.tsx) | [Button][park-button] | [Factory][ark-factory] |
| [`Calendar`](../src/components/calendar.tsx) | [Date Picker][park-date] | [Date Picker][ark-date] |
| [`Checkbox`](../src/primitives/checkbox.tsx) | [Checkbox][park-check] | [Checkbox][ark-check] |
| [`ChipsInput`](../src/components/ChipsInput.tsx) | [Tags Input][park-tags] | [Tags Input][ark-tags] and, via Sigrid's Combobox, [Combobox][ark-combo] for suggestions |
| [`Combobox`](../src/components/combobox.tsx) | [Combobox][park-combo] | [Combobox][ark-combo] |
| [`SearchableSelect`](../src/components/searchable-select.tsx) | Sigrid's select field and popup rows | [Combobox][ark-combo] through Ark UI 5.39.3 |
| [`HoverCard`](../src/components/hover-card.tsx) | Sigrid's popover surface | Sigrid's [Popover](../src/primitives/popover.tsx) over Ark UI 5.39.3 |
| [`DateField`, `DateRangeField`, `DateTimeField`](../src/components/DateField.tsx) | [Input][park-input] for the trigger, with Sigrid's `Calendar` in the popup | [Date Picker][ark-date] and [Adobe `@internationalized/date` 3.12.4](https://www.npmjs.com/package/@internationalized/date/v/3.12.4) for date values |
| [`DialogRoot` and dialog parts](../src/primitives/dialog.tsx) · [composed `Dialog`](../src/components/Dialog.tsx) | [Dialog][park-dialog] | [Dialog][ark-dialog]. The composed dialog also references [Radix focus restoration](#interaction-and-tokens). |
| [`Disclosure`](../src/components/disclosure.tsx) | — | [Collapsible][ark-collapse] |
| [`DropdownMenu` parts](../src/primitives/dropdown-menu.tsx) · [`ContextMenu`](../src/components/context-menu.tsx) | [Menu][park-menu] | [Menu][ark-menu]. `ContextMenu` composes Sigrid's menu parts. |
| [`Menubar`](../src/layout/menubar.tsx) | Sigrid's toolbar and menu rows | Sigrid's [DropdownMenu](../src/primitives/dropdown-menu.tsx) over Ark UI 5.39.3 |
| [`FileDrop`](../src/components/file-drop.tsx) | [File Upload][park-upload] | [File Upload][ark-upload] |
| [`FormField`](../src/components/form-field.tsx) | [Field][park-field] | — |
| [`Input`](../src/primitives/input.tsx), [`InputGroup`](../src/components/input-group.tsx), [`Textarea`](../src/primitives/textarea.tsx) | [Input][park-input] and [Textarea][park-textarea] | [Field][ark-field] |
| [`Kbd` and `Shortcut`](../src/primitives/kbd.tsx) | [Kbd][park-kbd], plain variant | — |
| [`Note`](../src/components/note.tsx) | [Alert][park-alert] | — |
| [`Popover` parts](../src/primitives/popover.tsx) | [Popover][park-popover] | [Popover][ark-popover] |
| [`Progress`](../src/primitives/progress.tsx#L1) | [Progress][park-progress], determinate track and range. `ProgressRing` and `ProgressSegments` are Sigrid's. | Native `progressbar` semantics implemented in Sigrid |
| [`RadioGroup` and `RadioGroupItem`](../src/primitives/radio-group.tsx) | [Radio Group][park-radio] as a reference for the 18 px round control | [Radio Group][ark-radio] |
| [`Select`](../src/primitives/select.tsx) | [Select][park-select] | [Select][ark-select] |
| [`Sheet` parts](../src/primitives/sheet.tsx) · [`Drawer`](../src/layout/drawer.tsx) | [Drawer][park-drawer] | [Drawer][ark-drawer]. `Drawer` composes Sigrid's sheet parts. |
| [`Slider`](../src/primitives/slider.tsx) | [Slider][park-slider] | [Slider][ark-slider] |
| [`Switch`](../src/primitives/switch.tsx) | [Switch][park-switch] | [Switch][ark-switch] |
| [`Tabs` parts](../src/primitives/tabs.tsx) · [`DocumentTabs`](../src/layout/document-tabs.tsx) | [Tabs][park-tabs] | [Tabs][ark-tabs]. `DocumentTabs` uses Sigrid's tab parts. |
| [`Toasts`](../src/components/Toasts.tsx) | [Toast][park-toast] | [Toast][ark-toast] for timing, presence and the region |
| [`ToggleGroup` and `ToggleGroupItem`](../src/primitives/toggle-group.tsx) | [Segment Group][park-segment] | [Toggle Group][ark-toggle] |
| [`Tree`](../src/assemblies/tree.tsx) | [Tree View][park-tree] | [Tree View][ark-tree] |
| [`Collapsible`, `Field`, `PopoverPrimitive`](../src/primitives/headless.ts) | — | Direct re-exports of [Collapsible][ark-collapse], [Field][ark-field] and [Popover][ark-popover] |
| [`OverlayPortal`](../src/internal/portal.tsx), [`DirectionProvider`](../src/internal/direction.tsx) | — | [Portal][ark-portal] and [LocaleProvider][ark-locale] respectively. Sigrid integrates the layer index from [Zag Dismissable 1.45.0](https://www.npmjs.com/package/@zag-js/dismissable/v/1.45.0) and the live-region marker from [Zag Aria Hidden 1.45.0](https://www.npmjs.com/package/@zag-js/aria-hidden/v/1.45.0) through Ark. |

## Interaction and tokens

| Original | What Sigrid uses | Code and evidence |
|---|---|---|
| **Park UI**, [theme tokens at the recorded commit][park-theme] | Control sizing, type scale, nested radii and layered elevation as visual targets. Sigrid adapts them into its own density and radius scales and keeps the layered elevation recipes in the theme stylesheet. | [Theme stylesheet](../src/styles/theme.css) · [density](../src/density.ts) · [Park notice](../THIRD_PARTY.md#park-ui) |
| **designmotionhq**, [icon-library reel at 0:49](https://www.instagram.com/reel/Dgf8AmuBdSO/) | Inspiration for reviewing the weight of an icon beside its label. Sigrid applies the principle with its own type roles, icon sizes and shared stroke. | [Typography](../DESIGN.md#typography) · [Iconography](../DESIGN.md#iconography) · [theme stylesheet](../src/styles/theme.css) |
| **Radix Colors**, [Understanding the scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale), alongside Park's scale | The 12-step role model for surfaces, states, borders, fills and text. Sigrid computes its own OKLCH colors for its hues and tones. The theme engine also uses the step 11/12 contrast principle for colored text. | [`hueScale` and `grayScale`](../src/hues.ts) · [theme engine](../src/theme-engine.ts#L283) |
| **Radix Primitives**, [`FocusScope`](https://github.com/radix-ui/primitives/blob/main/packages/react/focus-scope/src/focus-scope.tsx) | The pattern of deferring focus restoration until the modal has exited. The exact upstream revision read was unrecorded. | [`useCloseFocus`](../src/components/Dialog.tsx#L48) |
| **Fluent 2 / Microsoft**, [durations](https://github.com/microsoft/fluentui/blob/a568b4db7806f8642ab4ad296d2c80ad512de8a8/packages/tokens/src/global/durations.ts) and [curves](https://github.com/microsoft/fluentui/blob/a568b4db7806f8642ab4ad296d2c80ad512de8a8/packages/tokens/src/global/curves.ts) at `a568b4d` | Exact token values for `durationFaster` 100 ms, `durationFast` 150 ms, `durationNormal` 200 ms, and the `curveDecelerateMid`, `curveAccelerateMin` and `curveEasyEase` Bézier curves. The named motions, springs and long durations are Sigrid's. | [Motion implementation](../src/internal/motion-impl.tsx#L49) · [motion registry](../src/internal/motion-registry.ts#L10) · [ADR-0002](adr/0002-motion-registry.md) |
| **Google Material Color Utilities**, [`@material/material-color-utilities` 0.4.0](https://www.npmjs.com/package/@material/material-color-utilities/v/0.4.0) ([source](https://github.com/material-foundation/material-color-utilities)) | Library calls to `Hct`, `SchemeTonalSpot` and `TemperatureCache` for the seed, its complement and tertiary. The `clean`, `bold` and `soft` theme combinations are Sigrid's. | [`palette.ts`](../src/palette.ts#L1) |
| **Myndex APCA-W3 0.1.9** ([versioned source](https://unpkg.com/apca-w3@0.1.9/src/apca-w3.js)) · **W3C WCAG**, [contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) | The local APCA calculation uses the reference constants and returns absolute lightness contrast. Relative luminance and contrast ratio follow WCAG. The rule for labels on fills is Sigrid's ADR decision, which calls it Apple/Radix-style. | [`apca`, `contrast` and `labelReads`](../src/theme-engine.ts#L56) · [ADR-0003](adr/0003-a-label-reads-on-its-fill.md) |
| **W3C WAI-ARIA APG**, [Toolbar](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) | One Tab stop, with arrows and Home/End inside the toolbar. Sigrid implements roving focus and shares it with `BottomTabs`. | [Toolbar focus management](../src/layout/toolbar.tsx#L1) · [BottomTabs](../src/layout/bottom-tabs.tsx) |
| **W3C WAI-ARIA APG**, [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) | Guidance for preserving native text-editing keys while a user navigates suggestions. | [`CommandPalette`](../src/assemblies/command-palette.tsx) · [`SearchableSelect`](../src/components/searchable-select.tsx) |
| **Ariakit**, [Hovercard disclosure](https://ariakit.com/examples/hovercard-disclosure), [Searchable select](https://ariakit.com/examples/select-combobox), [Menubar](https://ariakit.com/components/menubar) and [Tooltip](https://ariakit.com/reference/tooltip#hideonhoveroutside), live documentation read December 2026 | Inspiration for keyboard access to a preview, a searchable picker with a persistent trigger, a classic application menu and hoverable hints. | [`HoverCard`](../src/components/hover-card.tsx) · [`SearchableSelect`](../src/components/searchable-select.tsx) · [`Menubar`](../src/layout/menubar.tsx) · [`Tooltip`](../src/primitives/tooltip.tsx) |
| **Ariakit Styles** v0.2 preview, [Frame](https://preview.ariakit.com/tailwind/styles/ak-frame/) and [App Shell recipe](https://preview.ariakit.com/react/recipes/app-shell/) | Inspiration for separating the content padding, frame inset and viewport clearance, and for sharing a column gutter. Sigrid applies its own scale and concentric-radius policy. | [Layout patterns](patterns.md#inside-a-region-piles-rows-grids-and-one-parts-own-place) · [`Popover`](../src/primitives/popover.tsx) · [`ToggleGroup`](../src/primitives/toggle-group.tsx) |
| **MUI Core and MUI X**, [Material UI v9.6.0](https://mui.com/material-ui/all-components/) theme and components, [Data Grid](https://mui.com/x/react-data-grid/), [Date and Time Pickers](https://mui.com/x/react-date-pickers/), [Charts](https://mui.com/x/react-charts/) and [Tree View](https://mui.com/x/react-tree-view/) at MUI X v9.19.0, live documentation read on 2026-12-04 | A comparative reference for tokens, base rendering and component features, filtered through Sigrid's owner rules. No code, recipe, style or asset was taken. The first result is in the base styles: the body's smoothing for Firefox on macOS, and a bare `b` or `strong` at the semibold weight, as MUI's baseline gives them its bold. The second is in `DataTable`: columns a person resizes, hides and pins, as the Data Grid's are, written on Sigrid's own handle and menu. The other gaps wait for the owner. | [MUI comparative reference](mui-reference.md) · [theme stylesheet](../src/styles/theme.css) · [`DataTable`](../src/assemblies/DataTable.tsx) |
| **Mantine**, [Colors generator](https://mantine.dev/colors-generator/) (v9.9.0, live documentation read on 2026-12-07) | Layout and workflow inspiration for Sigrid's showcase Colors generator: two-column base-colour picker and preset pills, seamless horizontal tonal ribbon with an elevated seed tile and info switch, live URL sharing, variant preview table, and copyable code blocks. No code, styles or colour math were taken; Sigrid uses its own OKLCH 12-step scale, contrast-verified theme engine, Light/Dark previews and `ThemeGallery` integration. | [`ColorsGenerator`](../showcase/colors-generator.tsx) · [`ThemeGalleryDemo`](../showcase/demos/foundations.tsx) |
| **Microsoft Windows 11**, [Snap Layouts guidance](https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/ui/apply-snap-layout-menu) | Host integration for the operating system's Snap Layouts over the maximize button, following Imago's window pattern. | [`WindowControls`](../src/layout/title-bar.tsx) · [`useSnapLayouts`](../tauri/snap-layouts.ts) |
| **Chrome Developers**, [edge-to-edge](https://developer.chrome.com/docs/css-ui/edge-to-edge), [viewport resize](https://developer.chrome.com/blog/viewport-resize-behavior), [URL-bar resize](https://developer.chrome.com/blog/url-bar-resizing) and [OS text scale](https://developer.chrome.com/docs/modern-web-guidance/guides/accessibility/respect-os-text-scale) | Mobile platform references for safe-area sizing, keyboard and address-bar behaviour, and system text scaling. | [Mobile guide](mobile.md) · [viewport hook](../src/internal/app-height.ts) · [theme stylesheet](../src/styles/theme.css) |

## Interaction sounds

The sound design uses two references from the 2026-12-03 sound-system discussion. Their exact upstream revisions at
the time of the discussion were unrecorded.

| Original reference | Idea used in Sigrid | Sigrid code |
|---|---|---|
| **UI SFX**, by Romain Simon. [Sound Library](https://uisfx.com/#sound-library) · [semantic cue design](https://github.com/romainsimon/uisfx#why-semantic-cues) · [cue taxonomy](https://github.com/romainsimon/uisfx/blob/main/docs/taxonomy.md) · [source catalogue](https://github.com/romainsimon/uisfx/blob/main/packages/uisfx/src/catalog.ts) | Separate what happened in the UI from which sound plays. Sigrid maps bridge events and tones to its own cue IDs, then resolves each cue to a default sound, a replacement or silence. | [`eventToSoundCue`](../src/internal/interaction-sound.ts#L115) · [`InteractionSoundMap`](../src/internal/interaction-sound.ts#L14) · [`useInteractionSound`](../src/internal/interaction-sound.ts#L143) |
| **Button Sounds**, by Josh W. Comeau. [Sound Playground](https://buttons.joshwcomeau.com/) · [project README](https://github.com/joshwcomeau/button-sounds#button-sounds) | Audition individual tactile sounds on demand. Sigrid's Listen controls preview a selected library sound or the sound assigned to a specific event. | [`SoundSettings` and its `listen` handler](../src/assemblies/sound-settings.tsx#L82) · [`playInteractionSound`](../src/internal/interaction-sound.ts#L130) |
| **Web Audio API**, [`AudioContext`](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext) · [`createOscillator()`](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/createOscillator) · [`createGain()`](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/createGain) | Browser API used to synthesize procedural sounds and to decode and play recordings at the selected volume. | [`SOUND_RECIPES`](../src/internal/interaction-sound-bank.ts) · [sample playback](../src/internal/interaction-sound-samples.ts) |
| **Web Audio API** [`AnalyserNode`](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode) · [`decodeAudioData()`](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/decodeAudioData), **Media Capture** [`getUserMedia()`](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) and **Web Speech API** [`SpeechRecognition`](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) | Browser APIs used to read the microphone's level, to work out the peaks of a recording and, where the browser has it, to turn speech into text. No package is added. | [`useDictation`](../src/assemblies/use-dictation.ts) · [`loadPeaks`](../src/internal/audio-peaks.ts) |

The 49 procedural sounds are synthesized at playback across seven per-ambient packs (`INTERACTION_SOUND_PACKS`, one
for each Sigrid ambient direction in [ambients.ts](../src/ambients.ts)). Sigrid's **Corporate** (Precision) recipes
carry forward the original profiles in [`interaction-sound.ts` at `1e9598e`](https://github.com/acaprino/sigrid/blob/1e9598e4580676e4c835cdaf5be0ca97d699747b/src/internal/interaction-sound.ts),
paired with **Focus** (Felt), **Neo-Tokyo** (HUD), **Desk**, **Warm**, **Editorial** and **Kinetic** profiles in
[Sigrid's sound bank](../src/internal/interaction-sound-bank.ts#L1).
The toolkit ships zero imported packages, recordings, rendered audio assets or recipe code from the two projects.

| Ambient pack | `commit` | `toggle` | `delete` | `reject` | `undo` | `detent` | `cue` |
|---|---|---|---|---|---|---|---|
| `corporate` (Precision) | `commit` | `toggle` | `delete` | `reject` | `undo` | `detent` | `cue` |
| `focus` (Felt) | `felt-rise` | `felt-click` | `felt-drop` | `felt-thud` | `felt-return` | `felt-tick` | `felt-ping` |
| `neotokyo` (HUD) | `hud-lock` | `hud-switch` | `hud-purge` | `hud-deny` | `hud-revert` | `hud-notch` | `hud-ping` |
| `desk` | `desk-commit` | `desk-toggle` | `desk-delete` | `desk-reject` | `desk-undo` | `desk-detent` | `desk-cue` |
| `warm` | `warm-commit` | `warm-toggle` | `warm-delete` | `warm-reject` | `warm-undo` | `warm-detent` | `warm-cue` |
| `editorial` | `editorial-commit` | `editorial-toggle` | `editorial-delete` | `editorial-reject` | `editorial-undo` | `editorial-detent` | `editorial-cue` |
| `kinetic` | `kinetic-commit` | `kinetic-toggle` | `kinetic-delete` | `kinetic-reject` | `kinetic-undo` | `kinetic-detent` | `kinetic-cue` |

With the procedural bank, passing `pack` on `InteractionSound` and `SoundSettings` selects the ambient's seven defaults
while still letting any event pick from all 49 sounds or mute with `null`. [`useKeptSound`](../src/assemblies/kept-sound.ts#L71) stores the opt-in state, volume and assignments.
The [settings example](../agents/examples/settings.tsx) wires the same preferences to playback and the settings
panel. The [showcase demo wrapper](../showcase/demo-sound.tsx) gives each component demo its own preferences and
displays the latest cue it emits. Local per-ambient recordings generated with `scripts/ambient-sounds.py` live under
the gitignored `sounds/ambients/<ambient>/` folder and are served automatically by the local showcase on loopback
(`/__sigrid/sounds/ambients/<ambient>/manifest.json`) without entering the npm package.

### Local starter recordings

The local showcase uses seven prepared mono PCM WAVs at 48 kHz under `sounds/starter`. The five source WAVs were
supplied by the owner on 2026-12-03. Error and Signal use takes from the [2026-12-03 ElevenCreative flow](https://elevenlabs.io/app/flows/aSsMz2pWIBhyXSD3iVtD),
generated with ElevenLabs Sound Effects v2 (`eleven_text_to_sound_v2`). The samples were adapted by trimming,
fading and setting peak levels. This is the recorded set shown in the [local showcase](../showcase/local-sound-samples.ts).

| Cue and prepared file | Source in `sounds/` | Processing and peak |
|---|---|---|
| `commit.wav` | `conferma.wav` | 486 ms, −6 dBFS |
| `toggle.wav` | `switch.wav` | 220 ms, −9 dBFS |
| `delete.wav` | `elimina.wav` | 240 ms, low-pass at 1250 Hz, −9 dBFS |
| `reject.wav` | `elevenlabs/errore-2.mp3` (`y8GYFRapX4VYHhNpe3x8`) | 335 ms, 180–1750 Hz filtering before pitching down one octave, −8 dBFS |
| `undo.wav` | `annulla.wav` | Start at 55 ms, keep 430 ms, −8 dBFS |
| `detent.wav` | `slider.wav` | 110 ms, −12 dBFS |
| `cue.wav` | `elevenlabs/segnale-3.mp3` (`Dc1NbS5X6NZJngu4t6ON`) | 290 ms, low-pass at 750 Hz, −9 dBFS |

The owner-supplied Undo take keeps its two midrange notes. In every ElevenLabs Undo take, more than 70% of the energy
was below 150 Hz. [Asset terms and package scope](../THIRD_PARTY.md#local-interaction-sound-recordings).

### Local per-ambient recordings

Alongside the starter set, Sigrid provides seven per-ambient sets (49 mono 48 kHz PCM WAVs under
`sounds/ambients/<ambient>/`, one per `AmbientId`: `neotokyo`, `desk`, `corporate`, `warm`, `focus`,
`editorial`, `kinetic`) adapted from the [2026-12-09 ElevenCreative flow](https://elevenlabs.io/app/flows/krHFK1o9DTLxYMMXDnF6),
generated with ElevenLabs Sound Effects v3 (`eleven_text_to_sound_v3`, 3 takes per cue, 147 takes total). Each cue is
scored for low-end clarity and mastered with FFmpeg via [`scripts/ambient-sounds.py`](../scripts/ambient-sounds.py) to
72–290 ms active durations, high-pass filtering (140–200 Hz), per-ambient low-pass shaping (2.6–9.2 kHz), and calibrated
peak targets (−5.8 to −10.8 dBFS). Optional subpath entries (`@acaprino/sigrid/sounds`, `@acaprino/sigrid/sounds-<ambient>`,
`@acaprino/sigrid/sounds-starter`) bundle each set on demand as inline WAV data URLs for suite apps (zero bundle cost
when unused), alongside the seven procedural Web Audio packs in [`interaction-sound-bank.ts`](../src/internal/interaction-sound-bank.ts).

## Component inspiration recorded in design decisions

| Original item | Sigrid component | What transferred and evidence |
|---|---|---|
| **@jaimintf**, [ten rules for familiar app interactions](https://x.com/jaimintf/status/2123786458721116225), 2026-11-20 | [Familiar interaction defaults](patterns.md#familiar-interaction-defaults) · [`Thumbnail`](../src/primitives/thumbnail.tsx) · [`AttachmentsSection`](../src/assemblies/Attachments.tsx) · [`Heading`](../src/primitives/heading.tsx) | Interaction guidance adapted to Sigrid's existing parts and conventions. Sigrid implements blurred previews in its own attachment frames and balances titles beside its shared icons. |
| **[Apache ECharts](https://echarts.apache.org/en/index.html)**, [axis pointer](https://echarts.apache.org/handbook/en/concepts/axis/) and [Mark Line example](https://echarts.apache.org/examples/en/editor.html?c=line-markline), seen 2026-12-05 | [`LineChart` and `BarChart`](../src/assemblies/Chart.tsx) | Inspiration for the inspection guide and labeled reference lines. Sigrid implements both with Recharts and its own tokens. |
| **IBM Carbon**, [Axes and labels](https://www.carbondesignsystem.com/building-blocks/data-visualization/axes-and-labels), seen 2026-12-05 | [`BarChart`](../src/assemblies/Chart.tsx) | Inspiration for a clear zero baseline on comparison charts. |
| **shadcn/ui**, [Chart](https://ui.shadcn.com/docs/components/base/chart), seen 2026-12-05 | [`ChartTooltip`](../src/assemblies/Chart.tsx) | Inspiration for the visual hierarchy of a category heading, series markers and aligned values. Sigrid uses its own typography and overlay tokens. |
| **shadcn.io**, [Minimal Contact Form](https://www.shadcn.io/blocks/contact-minimal), public preview seen 2026-12-06 | [`ContactForm`](../src/assemblies/contact-form.tsx) | Inspiration for the three-field form and its in-place confirmation. Sigrid implements both with its existing fields, buttons and tokens. |
| **shadcn/ui**, [Theming](https://ui.shadcn.com/docs/theming) and [Card](https://ui.shadcn.com/docs/components/card), zinc base colour, seen 2026-12-10 | [`clean` direction](../src/directions.ts) · [direction physics](../src/styles/theme.css) | Inspiration for a white page and a zinc near-black one, a flat card told by a 1px hairline, 24px inside a card under an 18px title and 40px controls. The grays are computed in OKLCH by Sigrid's engine, which also holds the contrast; no code or stylesheet is copied. |
| **Kokonut UI**, [Save Status](https://kokonutui.com/docs/feedback/save-status), [AI Inline Edit](https://kokonutui.com/docs/ai/ai-inline-edit) and [File Upload](https://kokonutui.com/docs/inputs/file-upload), reviewed 2026-12-05 | [SaveStatus](../src/components/save-status.tsx), [selection review](../src/assemblies/selection-review.tsx), [attachments demo](../showcase/main.tsx) | Interaction references for a persistent save result, a suggested edit with accept or discard, and a recoverable per-file error. Local implementations. |
| **Kokonut UI**, [Widget Grid 3.0.0 (CD-05)](https://kokonutui.com/docs/cards/bento-grid), [source](https://kokonutui.com/r/bento-grid.json), reviewed 2026-12-09 | [`WidgetGrid`](../src/assemblies/widget-grid.tsx) · [`GridEngine`](../src/internal/widget-grid-engine.ts) | Adapted the 120 Hz spring physics engine (3D lift, velocity-driven tilt, throw inertia, distance-staggered FLIP reflow), long-press lift, live 2-to-6 column corner resize, cutting-mat slot dots, spotlight dimming, size cross-fade and keyboard reorder/resize. Sigrid supplies theme tokens, icons, focus rings, RTL gestures, motion preferences, interaction bridge events and English/Italian words. [MIT notice](../THIRD_PARTY.md#kokonut-ui-design-reference). |
| **appbrainy** (Instagram), «6 screens every app needs», slide 02 «Sign up: ask for one thing first», seen 2026-12-06 (no direct link recorded) | [`CoverLayout`](../src/layout/cover-layout.tsx) · [Farther example](../showcase/written/farther.tsx) | Inspiration for a first screen with a photograph as its ground, one sentence over it and a raised panel of ways to go on, with no fields. Sigrid draws it with its own tokens, buttons and a fixed ink over the picture. |
| **Start UX Design** (startuxdesign.com), illustration of a calendar day on a phone, seen 2026-12-06 (no direct link recorded) | [`Schedule` `header`](../src/assemblies/schedule.tsx) · [Hours example](../showcase/written/hours.tsx) | Inspiration for the month in the head of the screen over a week strip and the hours of one day. Sigrid composes it from `PageHead`, `DayStrip` and `Schedule`. |
| **Start UX Design** (startuxdesign.com), illustration of a run's page on a phone («Morning run»), seen 2026-12-06 (no direct link recorded) | [Stride example](../showcase/written/stride.tsx) | Inspiration for a run's page: the route on a map, three figures, the splits as bars with the fastest highlighted, one solid action at the foot. Sigrid composes it from `NavPages`, `Card`, `Picture`, `Metric`, `Progress` and `Section`; the map is drawn by the example. |
| **Wikimedia Commons**, five photographs (dronepicr, CC BY 2.0; Peleg, Eileen Sandá and Dreizung, public domain; A_Peach, CC BY 2.0), retrieved 2026-12-06 | [Farther example](../showcase/written/farther.tsx) · [`showcase/public/photos/`](../showcase/public/photos/) | Copied as 960px thumbnails and recompressed; the cover is a crop of its thumbnail. Titles, links and licences in [THIRD_PARTY.md](../THIRD_PARTY.md#showcase-photographs); the app shows each credit with its photograph. |
| **Kokonut UI**, [Now Playing CD-03](https://kokonutui.com/docs/cards/liquid-glass-card), public documentation seen 2026-12-06 | [`AudioPlayer` record variant](../src/assemblies/audio-player.tsx) and [rotary track](../src/assemblies/audio-player-record.tsx) | Inspiration for the disc as a seek control. Sigrid draws its own disc and progress arc and uses its native audio playback, controls and theme tokens. |
| **Kokonut UI**, [Action Search Bar 2.0.0 (NV-05)](https://kokonutui.com/docs/navigation/action-search-bar), [source](https://kokonutui.com/r/action-search-bar.json), reviewed 2026-12-09 | [`CommandPalette`](../src/assemblies/command-palette.tsx) · [`CommandsProvider`](../src/assemblies/commands.tsx) | Adapted fuzzy subsequence scoring and character highlighting, nested command pages with breadcrumbs and deep search path prefixes, recent commands section, in-row asynchronous progress/confirmation, and keyboard hints footer. Sigrid supplies Ark UI modal focus handoff, theme tokens, non-looping busy status, motion registry timings and English/Italian words. [MIT notice](../THIRD_PARTY.md#kokonut-ui-design-reference). |
| **Kokonut UI**, [Notification Stack CD-08](https://kokonutui.com/docs/cards/notification-stack), public documentation seen 2026-12-06 | [`Toasts` stack variants](../src/components/Toasts.tsx) | Inspiration for overlapping notices that open on hover. Sigrid supplies the layout, controls, tokens and toast lifecycle. |
| **affectUI** [Agent Graph](https://www.affectui.com/components/agent-graph) and [Agent State Machine](https://www.affectui.com/components/agent-state-machine) | [`GraphCanvas`](../src/assemblies/GraphCanvas.tsx) | Ideas for run states, actions on nodes and controls to jump to waiting or failed nodes. The [design record](component-inventory.md#L462) identifies the ideas and records that Sigrid wrote its own implementation. [Introduction commit](https://github.com/acaprino/sigrid/commit/373f232afd870d26722636218f72a0a72c12e2df). |
| **affectUI** [Skeleton and Loading](https://www.affectui.com/components/skeleton) | [`Skeleton` and `Loading`](../src/primitives/skeleton.tsx) | Fixed-size placeholders that reserve layout, plus delayed loading announcements. Sigrid draws static shapes. The [design record](component-inventory.md#L521) credits the idea and records a local implementation. [Introduction commit](https://github.com/acaprino/sigrid/commit/776251a35b56dae4adff24d752269963ab81a447). |
| **affectUI** [Voice Session](https://www.affectui.com/components/voice-session), [Writing Assistant](https://www.affectui.com/components/writing-assistant), [Chat Composer](https://www.affectui.com/components/chat-composer) and [Message Actions](https://www.affectui.com/components/message-actions), as published on 2026-12-04 | [`Waveform`](../src/primitives/waveform.tsx) · [`AudioPlayer`](../src/assemblies/audio-player.tsx) · [`Dictation`](../src/assemblies/dictation.tsx) and [`useDictation`](../src/assemblies/use-dictation.ts) · [`Transcript`](../src/assemblies/transcript.tsx) | Inspiration for the arrangement, taken from the public pages: a card with a heading, a body and a foot; a voice as thin bars with a dotted line for silence; a transcript as rows of speaker, picture and words; the words appearing as they are spoken; and the state as a label in the heading. Sigrid wrote its own code with its own tokens and parts; the source of those components was not read. The [design record](component-inventory.md) holds the rows. |
| **affectUI** [Response Stream](https://www.affectui.com/components/response-stream), public preview and API documentation read on 2026-12-09 | [`ResponseStream`](../src/components/response-stream.tsx) · [`response-stream-model`](../src/internal/response-stream-model.ts) | Inspiration for the controlled four-state agent answer lifecycle (`streaming`, `stopped`, `failed`, `done`), steer and queued chips above the header (folding past three), character-offset steer bend dividers, deterministic 3x3 pixel agent mark, trailing half-word buffering, fenced code blocks, `Esc` stop shortcut and sentence-level live announcements. The Pro source was not read; Sigrid wrote its own implementation using its theme tokens, `ownColorAttrs`, `Button`/`Badge`/`Kbd`/`CopyButton` controls, icons across all packs, registry-gated non-looping motion (omitting blur, gradients and infinite loops), RTL layout, forced-colors rules and English/Italian words. The [design record](component-inventory.md) holds the row. |
| **MUI X Scheduler** v9.0.0-beta.17, [Event Timeline](https://mui.com/x/react-scheduler/event-timeline/events/), its [presets](https://mui.com/x/react-scheduler/event-timeline/presets/) and [Event Calendar views](https://mui.com/x/react-scheduler/event-calendar/views/), live documentation as published on 2026-12-04 | [`Schedule` Timeline view](../src/assemblies/schedule-timeline.tsx) · [`ScheduleSpanBar`](../src/assemblies/schedule-events.tsx) | Inspiration for the finish of a grid of rows by date: quieter weekend columns, a band of months over the dates, one-letter weekdays when the dates are many, a line at the present time, and room around the bars. No code, recipe or asset was taken. MUI's tinted bars with a coloured edge were left out: in Sigrid a colour given to a thing stays an 8px dot (R10), so a bar too narrow for its title keeps the dot and says the title in a hint. The [design record](component-inventory.md) describes the view. |
| **NTG Claude Tips 81**, style 04 | [`Steps`](../src/components/steps.tsx) | The arrangement of a guided sequence with step markers. The [design record](component-inventory.md#L373) supplies the title and style number. The publication URL and revision remain unverified. |
| **Imago** `im-shell`, `regions` and desktop guard | [`AppShell`](../src/layout/app-shell.tsx#L1) · [desktop guard](../src/internal/desktop-guard.ts) | Responsive frame regions, focus navigation between regions and the desktop-window behaviour. Sigrid's source names the old Imago symbols. [Imago shell documentation](https://github.com/acaprino/imago/blob/62ccc93/docs/desktop-shell.md). |
| **Imago** `im-panel` and **Xiox** content list | [`Panel`](../src/layout/panel.tsx#L1) | Header, tools, independently scrolling body and fixed footer. |
| **Imago** `im-mark`, `openPalette`, `createRegistry`, `mountApp` and window controls | [`ToolbarBrand`](../src/layout/toolbar.tsx) · [`CommandPalette`](../src/assemblies/command-palette.tsx#L1) · [commands](../src/assemblies/commands.tsx) · [scheme commands](../src/assemblies/scheme-commands.tsx#L12) · [window controls](../tauri/window-controls.ts) · [zoom](../tauri/zoom.ts) | Brand treatment, palette, key dispatch, look commands and window behaviour. The [Imago integration](https://github.com/acaprino/imago/blob/62ccc93/ts/app-window.tsx) shows the later Sigrid-based shell. The original symbols are named in [Sigrid's design record](component-inventory.md#L380). |
| **Imago** `im-stack`, `im-cluster`, `im-split`, `im-auto-grid`, `im-spacer`, `im-section`, `im-scroll` and related helpers | [Layout primitives](../src/primitives/layout.tsx#L8) | The shared layout vocabulary underlying `Column`, `Cluster`, `Split`, `Grid`, `Cell`, `Spacer`, `Section`, `ScrollArea`, `Page` and `Text`. |
| **Xiox** in Imago's Smooth shell | [`AppShell frame="sheet"`](../src/layout/app-shell.tsx#L30) · [`ToolbarTabs` and `ToolbarTab`](../src/layout/toolbar.tsx#L14) · [`DescriptionList`](../src/components/description-list.tsx) | A single work sheet on the window ground, view tabs next to the window brand, and facts in the inspector. The [Xiox showcase source](https://github.com/acaprino/sigrid/blob/f09a71707be2a1d8e8f8fa94452476b103031440/showcase/xiox.tsx#L1) records Imago's original capture path, `examples/demo/captures/smooth-light-over-bright.png`. That capture was unavailable in the current Imago checkout. |
| **Daodan** host permission prompt | [`PermissionRequest`, `PermissionItem` and `PermissionScope`](../src/components/permission-request.tsx) | The request to allow a tool to reach specific hosts. The [Sigrid introduction commit](https://github.com/acaprino/sigrid/commit/9885ceb0c2cd162e65ebce845fe757ced422ae3e) names Daodan as the source. |
| [**Ethel**](https://github.com/acaprino/ethel-app) Capture / Decide / Do, dictation and task rows | [`SheetPile`](../src/layout/sheet-pile.tsx) · [`LevelMeter`](../src/primitives/level-meter.tsx) · [`Count`](../src/primitives/count.tsx) · [`ItemRow` and `ItemList`](../src/components/item-list.tsx) | App patterns generalized into sheet navigation, microphone level, changing counts and task/dictation rows. [Design record](component-inventory.md#L527). |
| [**Qamille Mail**](https://github.com/acaprino/qamille-mail) message list, composer and archive | [`ContentSplit`](../src/layout/content-split.tsx) · [`ItemRow` drag](../src/components/item-list.tsx) · [`VirtualList`](../src/assemblies/virtual-list.tsx) · [`SheetContent`](../src/primitives/sheet.tsx) | Side-by-side mail and message panes, dragging messages to the composer, a virtual archive folder and composer width beside the list. [Design record](component-inventory.md#L539). |
| **Shinatama** terminal panes, file tree, answers and streamed browser | [`Dock`](../src/assemblies/Dock.tsx) · [`ContentSplit`](../src/layout/content-split.tsx) · [`ContextMenu`](../src/components/context-menu.tsx) · [`MarkdownBlocks`](../src/components/markdown-blocks.tsx) · [`FrameSurface`](../src/components/frame-surface.tsx) | Docked groups of tabs, tree beside file, row and tab menus, fenced command examples, and a surface for JPEG frames. `CodeView` also follows Shinatama's CodeMirror package selections. [Design record](component-inventory.md#L550) · [CodeMirror notice](../THIRD_PARTY.md#tanstack-table-tanstack-virtual-dnd-kit-tiptap-react-flow-xterm-and-codemirror). |
| **Mukade** sessions beside the transcript | [`SplitPane`](../src/layout/split-pane.tsx) | An independently scrolling, resizable split. [Design record](component-inventory.md#L551). |
| **Charles Liu**, [`charles-design-laws` at `3769248`](https://github.com/LemonFace0309/charles-skills/tree/37692481effc68b1f66597e23d88900a35495970/skills/drops/charles-design-laws) and **Jon Yablonski**, [Laws of UX](https://lawsofux.com/) | [Design laws](design-laws.md) | The review procedure, order of the laws and form of a review, rewritten around Sigrid's choices. |

## Libraries used by assemblies and tooling

These are integrations. Their UI decisions are recorded against the relevant component above. Exact pins and notices are in [`package.json`](../package.json) and [`THIRD_PARTY.md`](../THIRD_PARTY.md).

| Upstream library | Integration in Sigrid |
|---|---|
| [TanStack Table](https://tanstack.com/table) | [`DataTable`](../src/assemblies/DataTable.tsx). Columns, sorting and table state. |
| [TanStack Virtual](https://tanstack.com/virtual) | [`DataTable`](../src/assemblies/DataTable.tsx) and [`VirtualList`](../src/assemblies/virtual-list.tsx). Virtual rows, including in [`VirtualConversation`](../src/assemblies/virtual-conversation.tsx) via Sigrid's shared hook. |
| [dnd-kit](https://github.com/clauderic/dnd-kit) | [`ReorderList`](../src/assemblies/reorder-list.tsx). Pointer and keyboard sorting. |
| [Tiptap](https://github.com/ueberdosis/tiptap) and [ProseMirror](https://prosemirror.net/) | [`RichTextField`](../src/assemblies/RichTextField.tsx). Text editing, transactions and StarterKit extensions. |
| [React Flow](https://reactflow.dev/) and [dagre](https://github.com/dagrejs/dagre) | [`GraphCanvas`](../src/assemblies/GraphCanvas.tsx). Canvas, pan, zoom, links, minimap and ranked layout. [`graph.css`](../src/styles/graph.css) includes React Flow's packaged base CSS. |
| [xterm.js](https://github.com/xtermjs/xterm.js) and its Fit addon | [`Terminal`](../src/assemblies/Terminal.tsx) and [terminal theme](../src/assemblies/terminal-theme.ts). Emulation, fit and its packaged CSS. |
| [CodeMirror 6](https://codemirror.net/) and [Lezer](https://lezer.codemirror.net/) | [`CodeView`](../src/assemblies/CodeView.tsx), [theme](../src/assemblies/code-theme.ts) and [language loaders](../src/assemblies/code-languages.ts). Editing, highlighting, search and lazy languages. |
| [Recharts](https://recharts.org/) | [`LineChart`, `BarChart`, `PieChart` and `RadialGauge`](../src/assemblies/Chart.tsx). Plot rendering. |
| [Motion](https://github.com/motiondivision/motion) | [Motion implementation](../src/internal/motion-impl.tsx). Execution of the toolkit's scripted transitions and springs in the optional chunk. |
| [Tauri](https://v2.tauri.app/reference/javascript/api/) | [Native entry](../tauri/index.ts) and [API bridge](../tauri/api.ts). Optional native host calls. |
| [Tauri dialog plugin](https://v2.tauri.app/plugin/dialog/) (`@tauri-apps/plugin-dialog` 2.9.0, read for its commands) | [`createNativeDialogs`](../tauri/dialogs.ts). Integrated: the system's message, question, open and save windows through the plugin's `message`, `open` and `save` commands and their `buttons` shape; no code or dependency copied. |
| [CVA](https://github.com/joe-bell/cva), [clsx](https://github.com/lukeed/clsx), [tailwind-merge](https://github.com/dcastil/tailwind-merge) and [Tailwind CSS](https://tailwindcss.com/) | [Button](../src/primitives/button.tsx), [Badge](../src/primitives/badge.tsx), [`cn`](../src/lib/utils.ts) and [theme stylesheet](../src/styles/theme.css). Variants, utility class composition and styling. |
| [Puck](https://github.com/puckeditor/puck), including its transitive Radix Popover | [Showcase editor](https://github.com/acaprino/sigrid/blob/f09a71707be2a1d8e8f8fa94452476b103031440/showcase/editor/puck.tsx). Development-only drag, selection, outline and history. |
| [zero-slop-design](https://www.zeroslop.design/) 0.2.1 | [Vendored tool and notices](../tools/zero-slop-design/THIRD_PARTY_NOTICES.md) · [`DESIGN.md`](../DESIGN.md). The design-file format and linting tooling. |

## Historical sources and replacements

### SmoothUI and Base UI

The [Ethel ADR-0009 v3][ethel-v3] gives the context for SmoothUI 4.0.0 on the Base UI registry. The [Sigrid notice](../THIRD_PARTY.md#smoothui) names the older adaptations below. The active paths identified as SmoothUI adaptations are [`Empty`](../src/components/empty.tsx#L1) and [`Toasts`](../src/components/Toasts.tsx#L1).

| Original SmoothUI item | Sigrid code | Recorded change |
|---|---|---|
| [Select](https://smoothui.dev/r/base-nova/select.json) | [`Select`](../src/primitives/select.tsx) | The historical notice identifies SmoothUI's data API and shape. The current component declares Park's recipe and imports Ark Select. |
| [Radio Group](https://smoothui.dev/r/base-nova/radio-group.json) | [`RadioGroup`](../src/primitives/radio-group.tsx) · [`Swatches`](../src/components/Swatches.tsx) | The historical adaptation added Home/End and swatches. The current radio group uses Ark, with the old SmoothUI/Base UI reference still in the Swatches comment. |
| [Tooltip](https://smoothui.dev/r/base-nova/tooltip.json) | [`Tooltip`](../src/primitives/tooltip.tsx) | The earlier adaptation kept its structure and slots. Current code attributes the form to Park and uses Ark Tooltip. |
| [Kbd](https://smoothui.dev/r/base-nova/kbd.json) | [`Kbd` and `Shortcut`](../src/primitives/kbd.tsx) | Rewritten. The form now follows Park Kbd. |
| [Calendar](https://smoothui.dev/r/base-nova/calendar.json) | [`Calendar`](../src/components/calendar.tsx) · [date fields](../src/components/DateField.tsx) | Replaced by Ark Date Picker and Park recipes. |
| [Tags Input](https://smoothui.dev/r/base-nova/tags-input.json) | [`ChipsInput`](../src/components/ChipsInput.tsx) | Replaced by Ark Tags Input and Park's tags-input recipe. |
| [File Upload](https://smoothui.dev/r/base-nova/file-upload.json) | [`AttachmentsSection`](../src/assemblies/Attachments.tsx) | Replaced by Ark File Upload and Park's file-upload recipe. |
| [Toggle](https://smoothui.dev/r/base-nova/toggle.json) | [`ToggleGroup`](../src/primitives/toggle-group.tsx) | The historical notice records direct Base UI Toggle use at the time and says the SmoothUI Toggle item was skipped. Current code uses Ark Toggle Group and Park Segment Group. |

[Base UI](https://base-ui.com/react/overview/about) also supplied headless behaviour independently of SmoothUI. The [Qamille migration plan][qamille-plan] records the Sigrid 3.0.0 split, including Base UI Dialog, Drawer, Select, Popover, Menu, Tooltip, Checkbox, Radio Group, Toggle Group, Input and `useRender` under `Button` and `Badge`. The [current manifest](../package.json) and [Ark table](../THIRD_PARTY.md#ark-ui) record the completed migration away from that dependency.

### unlumen UI and shadcn/ui

The [Ethel ADR-0009 v4][ethel-v4] records the six free **unlumen UI** registry items read on 2026-11-19 in Sigrid's predecessor context. Its 2026-11-20 amendment records the rewrite and removal from the shared toolkit and Ethel. The table maps the historical source items to today's equivalent code, where available.

| Original unlumen registry item | Historical use | Current Sigrid counterpart |
|---|---|---|
| [`kbd`](https://ui.unlumen.com/r/kbd.json) | Key hint component | [`Kbd` and `Shortcut`](../src/primitives/kbd.tsx) |
| [`button`](https://ui.unlumen.com/r/button.json) | Button motion | [`Button`](../src/primitives/button.tsx) · [motion implementation](../src/internal/motion-impl.tsx) |
| [`animated-list`](https://ui.unlumen.com/r/animated-list.json) ([demo](https://ui.unlumen.com/components/animated-list)) | Stack list motion | [`ItemList`](../src/components/item-list.tsx) · [staged list](../src/internal/staged-list.tsx) |
| [`tabs`](https://ui.unlumen.com/r/tabs.json) | Sliding highlight for the layout switch | [`ToggleGroup`](../src/primitives/toggle-group.tsx) · [`Tabs`](../src/primitives/tabs.tsx) |
| [`sidebar-001`](https://ui.unlumen.com/r/sidebar-001.json) ([demo](https://ui.unlumen.com/components/sidebar-001)) | Gliding hover and turning disclosure arrow | [`Sidebar`](../src/layout/sidebar.tsx) · [`HoverFollow`](../src/primitives/hover-follow.tsx) |
| [`primitives-animate-tooltip`](https://ui.unlumen.com/r/primitives-animate-tooltip.json) | Hint entrance | [`Tooltip`](../src/primitives/tooltip.tsx) |

**shadcn/ui** appears in [Ethel's early ADR][ethel-v2] as the planned base over Radix and was superseded by SmoothUI. Sigrid's [inventory finding F25](component-inventory.md#L75) explicitly traces the old narrow-screen `DialogHeader` centering to [shadcn/ui's DialogHeader](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/dialog.tsx). The [current dialog](../src/primitives/dialog.tsx) follows the Park recipe. The [bare-border compatibility rule](../src/styles/theme.css#L667) still mentions shadcn popovers.

### Retired icon sources

The [icon notice](../THIRD_PARTY.md#icons) records [Lucide](https://github.com/lucide-icons/lucide) through 2026-11-24, and the removal on 2026-11-23 of [Fluent Color](https://github.com/microsoft/fluentui-system-icons), [Phosphor Duotone](https://phosphoricons.com/), [Solar Duotone](https://icon-sets.iconify.design/solar/), [Fluent Emoji Flat](https://github.com/microsoft/fluentui-emoji) and [Twemoji](https://github.com/twitter/twemoji). Fluent Color and Lucide had package dependencies. The other sets had vendored drawings. Their individual asset names and historical source revisions are unavailable in the checked Sigrid history.

## References with unconfirmed attribution

| Candidate source | Sigrid component or subsystem | Evidence and remaining gap |
|---|---|---|
| **affectUI** [Agent Steering](https://www.affectui.com/components/agent-steering) | [`AgentSteering`](../src/assemblies/agent-steering.tsx) · [`PromptInput`](../src/assemblies/prompt-input.tsx) | The same interaction is visible in both, including the plan, notes for the next step, immediate submission with Ctrl/Cmd+Enter and notes attached to the step that took them. Sigrid's [introduction commit](https://github.com/acaprino/sigrid/commit/470f68044136cf4ca97015b90e39b0600daa871b) names the interaction and leaves its origin unstated. |
| **affectUI** [Repo Map](https://www.affectui.com/components/repo-map) | [`Treemap` and `FileMap`](../src/assemblies/Treemap.tsx) | Both use area to show file size in a repository. The Sigrid [introduction commit](https://github.com/acaprino/sigrid/commit/b4ed985e90d38201db45fafeeff883d6f8022537) documents a local squarified layout and leaves the external attribution unstated. |
| **SmoothUI** [Contribution Graph](https://smoothui.dev/docs/components/contribution-graph), **unlumen UI** [GitHub Graph](https://ui.unlumen.com/components/github-graph), **GitHub** [Contributions calendar](https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile#contributions-calendar) | [`Heatmap`](../src/assemblies/Heatmap.tsx) | Comparable day-by-week activity grids. Sigrid writes its own grid, date arithmetic and colors. Its [introduction commit][native-commit] leaves a specific upstream source unstated. |
| **SmoothUI** [Coverflow Carousel](https://smoothui.dev/docs/components/coverflow-carousel), [Scrollable Card Stack](https://smoothui.dev/docs/components/scrollable-card-stack) | [`CardCarousel`](../src/assemblies/card-carousel.tsx) | Related carousel and stack patterns. The [introduction commit][native-commit] leaves the upstream attribution unstated. |
| **SmoothUI** [Card Swipe Deck](https://smoothui.dev/docs/components/card-swipe-deck) | [`SwipeDeck`](../src/assemblies/swipe-deck.tsx) | Related two-way card throw and velocity threshold. The [stacked deck commit][native-commit] leaves the upstream attribution unstated. |
| **Motion Primitives**, [Morphing Dialog](https://motion-primitives.com/docs/morphing-dialog) | [Lightbox](../src/assemblies/lightbox.tsx) | Visual reference for a thumbnail and its enlarged image sharing a transition. Sigrid uses its own dialog, geometry and timing. |
| **Motion Primitives**, [Transition Panel](https://motion-primitives.com/docs/transition-panel) | [Wizard](../src/assemblies/wizard.tsx) and [ContentSplit](../src/layout/content-split.tsx) | Visual reference for continuity while changing panels. Sigrid implements the step height and pane direction with its own registry and focus rules. |
| **Motion Primitives**, [Animated Group](https://motion-primitives.com/docs/animated-group) | [AttachmentsSection](../src/assemblies/Attachments.tsx) | Visual reference for staged group arrivals. The component uses Sigrid's existing row timing and stagger. |
| **Motion Primitives**, [Animated Number](https://motion-primitives.com/docs/animated-number) and [Scroll Progress](https://motion-primitives.com/docs/scroll-progress) | [Count](../src/primitives/count.tsx) and [OnThisPage](../src/components/on-this-page.tsx) | Visual references for showing numeric change and reading position. Sigrid's implementation uses its own count transition and actual pane scroll position. |

For a future entry, record the upstream project, component or symbol, revision or release where available, a direct source link, the Sigrid path or symbol, and the part that was copied, translated or used as inspiration. Cite the decision or commit when the relationship is historical. Keep copyright and licence notices in [`THIRD_PARTY.md`](../THIRD_PARTY.md).

[park-commit]: https://github.com/chakra-ui/park-ui/tree/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes
[park-theme]: https://github.com/chakra-ui/park-ui/tree/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/theme
[park-alert]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/alert.ts
[park-avatar]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/avatar.ts
[park-badge]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/badge.ts
[park-button]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/button.ts
[park-check]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/checkbox.ts
[park-combo]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/combobox.ts
[park-date]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/date-picker.ts
[park-dialog]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/dialog.ts
[park-drawer]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/drawer.ts
[park-field]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/field.ts
[park-input]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/input.ts
[park-kbd]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/kbd.ts
[park-menu]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/menu.ts
[park-popover]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/popover.ts
[park-progress]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/progress.ts
[park-radio]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/radio-group.ts
[park-segment]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/segment-group.ts
[park-select]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/select.ts
[park-slider]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/slider.ts
[park-switch]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/switch.ts
[park-tabs]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/tabs.ts
[park-tags]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/tags-input.ts
[park-textarea]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/textarea.ts
[park-toast]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/toast.ts
[park-tooltip]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/tooltip.ts
[park-tree]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/tree-view.ts
[park-upload]: https://github.com/chakra-ui/park-ui/blob/102769cc91a9d36753dbc5893c74b7954b495efe/packages/preset/src/recipes/file-upload.ts
[ark-avatar]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/avatar/index.js
[ark-check]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/checkbox/index.js
[ark-collapse]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/collapsible/index.js
[ark-combo]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/combobox/index.js
[ark-date]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/date-picker/index.js
[ark-dialog]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/dialog/index.js
[ark-drawer]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/drawer/index.js
[ark-factory]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/factory.js
[ark-field]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/field/index.js
[ark-locale]: https://unpkg.com/@ark-ui/react@5.39.3/dist/providers/locale/index.js
[ark-menu]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/menu/index.js
[ark-popover]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/popover/index.js
[ark-portal]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/portal/index.js
[ark-radio]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/radio-group/index.js
[ark-select]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/select/index.js
[ark-slider]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/slider/index.js
[ark-switch]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/switch/index.js
[ark-tabs]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/tabs/index.js
[ark-tags]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/tags-input/index.js
[ark-toast]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/toast/index.js
[ark-toggle]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/toggle-group/index.js
[ark-tree]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/tree-view/index.js
[ark-upload]: https://unpkg.com/@ark-ui/react@5.39.3/dist/components/file-upload/index.js
[ethel-v2]: https://github.com/acaprino/ethel-app/blob/a1bce967eaaa69b94545f6b7b544b3ea098fef33/docs/adr/ADR-0009-v2-ethel-redesign-stack-first.md
[ethel-v3]: https://github.com/acaprino/ethel-app/blob/a1bce967eaaa69b94545f6b7b544b3ea098fef33/docs/adr/ADR-0009-v3-ethel-redesign-stack-first.md
[ethel-v4]: https://github.com/acaprino/ethel-app/blob/a1bce967eaaa69b94545f6b7b544b3ea098fef33/docs/adr/ADR-0009-v4-ethel-redesign-stack-first.md
[qamille-plan]: https://github.com/acaprino/qamille-mail/blob/8f02d3b3899700cd083b3e0c86c3a070cd8e3d8d/docs/superpowers/plans/2026-11-22-qamille-su-sigrid.md
[native-commit]: https://github.com/acaprino/sigrid/commit/f09a71707be2a1d8e8f8fa94452476b103031440
