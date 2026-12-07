---
version: alpha
name: Sigrid UI
description: Shared design system of the owner's apps, ADHD first. Two mood colours set each theme; one accent shows where to look and what to click.
x-zsd:
  profile: "0.1"
  kind: project
  source:
    method: hybrid
    captured: 2026-11-20
    paths:
      - src/styles/theme.css
      - src/theme-engine.ts
      - src/theme-catalog.ts
      - src/styles/fonts.css
      - src/primitives
      - src/components
      - src/layout
      - src/assemblies
      - src/internal
      - docs/tokens.css
      - docs/component-inventory.md
      - showcase
  review:
    status: draft
  intent:
    audience: People who use the owner's apps (to-do, mail and more), many with ADHD.
    primary-task: Find, read and act on items with one clear action at a time.
    character: ADHD first. Neutral surfaces, one guiding accent, Park UI controls, calm gesture-only motion.
    density: "configurable: compact, normal (default), large"
    theme: light and dark; apps pass themes over the gray baseline; users can derive a palette from one colour
    references:
      - "Ark UI 5.39.3: behaviour, anatomy, keyboard."
      - "Park UI preset 102769c: sizes, variants, states, radius and shadow levels."
      - "Approved previews (2026-11-20) and owner rules R1 to R14."
      - "MUI Core 9.6 and MUI X 9.19 (2026-12-04): comparative reference, no code or recipe taken (docs/mui-reference.md)."
      - "Revisions: 2026-11-20 (R1/R2/R6, Vivid); 2026-11-30 (depths, shadows, radii); 2026-12-02 (bright, APCA 65, Five Tests, springs); 2026-12-03 (monotonic elevation, PreviewCard, soft default, calm tokens); 2026-12-04 (touch field parity, phone sheet pickers, FieldGroup)."
  preferences:
    must-use:
      - "Identity: calm neutral surfaces, one accent for action/state, red only for danger."
      - "R1: chosen list/nav row uses calm selection tint, medium stronger text and slim accent bar; one tint per view."
      - "R2: accent marks primary/add actions, selection, checked controls, main-view icons, progress and focus; the spot colour (derived or app's own) marks today and unread; everything else stays neutral."
      - "R3: one solid primary button per screen, solid red only to delete; other actions outline or ghost."
      - "R4: borders on inputs and outline buttons; shadows on raised surfaces; monotonic elevation without sunken fills or nested cards."
      - "R5: tabular counts (pills on nav rows); plain 12px key hints (caps if boxed), hidden on phones."
      - "R6: every nav row, section heading, menu item and settings group has a Sigrid icon or empty slot. An icon beside a label must match its visual weight at the rendered size."
      - "R7: soft default 4/6/10px (sharp 2/4/6, round 6/10/14), concentric containers (capped); round only for avatars/dots/switches; 4px grid; heights 36/32/28px (compact 32/28/24; large 40/36/32); icons 16/14px at 1.5 stroke; weights 400/500/600."
      - "R8: 2px accent focus ring, 2px offset (on border for fields), >=3:1 on every control."
      - "R9: accent text >=4.5:1 on all page surfaces (step 12 when step 11 falls short)."
      - "R10: user data colours appear as 8px dots."
      - "R11: default tone Vivid; Calm/Balanced/Vivid move accents, selection and marks, never surfaces."
      - "R12: toasts stack up to ten; Z outside text fields undoes in reverse time order."
      - "R13: settings show essential choices; extras sit in a closed Advanced fold."
      - "R14: shared controls keep their place across views, especially on phones."
      - "Native: gestures follow 1:1 and settle on a spring; touchdown uses opaque pressed tokens; active-tab tap scrolls to top; touch fields use body-lg."
    must-avoid:
      - Side rails and accent bars on cards or fields.
      - A border and a shadow on the same element.
      - Sunken `surface-ground` fills or nested `Card` in raised cards.
      - Hand-rolled surface classes where Sigrid ships a component.
      - Key hints drawn as boxes, unless `keys` is boxed.
      - Sparkles, bolts or info icons as decoration.
      - Gradients.
      - Blur on interface surfaces or glass without `material`.
      - Emoji in the interface (R6).
      - Looping animation, except loading skeletons.
      - Colour values outside the theme engine.
      - Data colours as filled blocks.
    preserve:
      - "Park UI controls: 36px normal (40px large), 14px text; light sidebar default, dark column optional."
      - "Outline fields and check/radio/switch borders use 3:1 control border; outline buttons use divider (3:1 if `controls` strong)."
      - "Toasts: inverted column by default, optional collapsible stack (max 10, newest bottom, errors persist until closed)."
      - "Motion: named registry movements, Fluent 2 tweens, calm/lively springs, gesture/live-data only, works when off."
      - "Colours: engine only (Park/Radix 12-step target), with opaque pressed tokens (`primary-active`, `destructive-hover/active`)."
      - "Coarse pointer: >=44px fields/pickers and rows, >=36px buttons in 44px target, body-lg text and fields, phone bottom-sheet pickers."
      - "R10 exception: colour picker uses 24px filled swatches."
      - "A part takes the colour the app gives it (`color`); absent, the theme's."
      - "Overlay dim backdrop: drop colour at 40%."
      - "The Font System sets Instrument Sans as the shared default for interface, titles and reading, with platform monospace for code."
  implementation:
    token-source: src/styles/theme.css
    component-sources:
      - src/primitives
      - src/components
      - src/layout
      - src/assemblies
      - src/internal
    style-sources:
      - src/theme-engine.ts
      - src/theme-catalog.ts
      - src/styles/theme.css
    font-assets:
      - src/styles/fonts.css
    image-assets: []
    icon-assets:
      - src/internal/SigridIcons/index.tsx
      - src/internal/OniIcons/index.tsx
      - src/internal/NeoTokyoIcons/index.tsx
      - src/internal/Section9Icons/index.tsx
      - src/internal/IntaglioIcons/index.tsx
      - src/internal/LucideIcons/index.tsx
      - src/internal/TablerIcons/index.tsx
      - src/internal/PhosphorIcons/index.tsx
      - src/internal/HugeiconsIcons/index.tsx
      - src/internal/RemixIcons/index.tsx
    checks: design-check.config.json
  unresolved:
    - "The 12-step Park and Radix palettes are the target; the engine computes roles in OKLCH, with no step names."
    - "Measurements at phone widths are not recorded."
    - "The colour values are an app's default theme from before 2026-11-19: the toolkit ships only the gray baseline (`BASE_THEME`). Restate them as roles or baseline values."
  layout:
    content-max: 1152px
    viewport-min: 320px
  breakpoints:
    md: 860px
  border:
    width-default: 1px
    color-control: "{colors.control-border}"
    color-divider: "{colors.divider}"
  elevation:
    xs: "0 1px 2px -1px #10101014, 0 1px 1px #1010100A, 0 0 0 1px #10101014"
    sm: "0 1px 2px #1010100F, 0 3px 6px -2px #10101014, 0 0 0 1px #10101014"
    md: "0 2px 4px -1px #1010100F, 0 8px 18px -4px #1010101C, 0 0 0 1px #10101014"
    lg: "0 4px 10px -2px #10101012, 0 16px 32px -6px #10101026, 0 0 0 1px #10101017"
    float: "0 8px 16px -4px #1010101A, 0 22px 40px -8px #1010102E, 0 0 0 1px #1010101A"
    xs-dark: "0 1px 2px #06060685, inset 0 1px 0 #EEEEEE1A, inset 0 0 0 1px #EEEEEE14"
    sm-dark: "0 2px 6px -1px #06060694, inset 0 1px 0 #EEEEEE1C, inset 0 0 0 1px #EEEEEE17"
    md-dark: "0 4px 12px -2px #0606068F, 0 12px 28px -6px #060606A8, inset 0 1px 0 #EEEEEE1F, inset 0 0 0 1px #EEEEEE1A"
    lg-dark: "0 8px 20px -4px #0606069E, 0 20px 44px -8px #060606BD, inset 0 1px 0 #EEEEEE21, inset 0 0 0 1px #EEEEEE1C"
    float-dark: "0 10px 24px -4px #060606A8, 0 24px 48px -8px #060606C7, inset 0 1px 0 #EEEEEE24, inset 0 0 0 1px #EEEEEE1F"
  motion:
    duration-press: 90ms
    duration-tooltip: 90ms
    duration-follow: 90ms
    duration-leave: 90ms
    duration-mark: 90ms
    duration-release: 140ms
    duration-turn: 140ms
    duration-popup: 140ms
    duration-slide: 140ms
    duration-land: 140ms
    duration-list: 190ms
    duration-row: 190ms
    duration-sheet: 280ms
    duration-toast: 190ms
    easing-enter: "cubic-bezier(0.16,1,0.3,1)"
    easing-exit: "cubic-bezier(0.4,0,1,1)"
    easing-move: "cubic-bezier(0.22,1,0.36,1)"
    tooltip-delay: 450ms
  icons:
    size-md: 16px
    size-sm: 14px
    dot: 8px
    dot-sm: 6px
    stroke: 1.5
    cap: round
  layers:
    frame-overlay: 40
    overlay: 50
    overlay-step: 3
    toasts: 1000
  density:
    compact: "controls 32/28/24px, pads 12/10/8px, row 32px, row-pad 8px"
    large: "controls 40/36/32px, pads 18/14/12px, row 48px, row-pad 12px"
  accessibility:
    target-min: "{spacing.touch-target}"
    focus-width: 2px
    focus-offset: 2px
    focus-color: "{colors.accent-text}"
    contrast-text: 4.5
    contrast-control: 3
  modes:
    dark:
      colors:
        primary: "#267C77"
        primary-hover: "#116E6A"
        primary-active: "#005F5C"
        on-primary: "#F6FEFD"
        accent-text: "#81C6C1"
        accent-soft: "#0C3230"
        selected: "#1A3634"
        on-selected: "#DBF0EE"
        surface: "#101010"
        on-surface: "#EEEEEE"
        surface-ground: "#0A0A0A"
        surface-raised: "#171717"
        surface-overlay: "#1C1C1C"
        surface-popover: "#222222"
        text-soft: "#C7C7C7"
        text-muted: "#9E9E9E"
        divider: "#2A2A2A"
        control-border: "#424242"
        destructive: "#FF9A8D"
        destructive-hover: "#F38779"
        destructive-active: "#E57466"
        on-destructive: "#17161A"
        destructive-soft: "#3D2420"
        success: "#7FD3A0"
        warning: "#F0B85A"
        info: "#9DB8EA"
        highlight: "#4F3F08"
        subtle-fill: "#232525"
        backdrop: "#05060666"
colors:
  primary: "#006F6B"
  primary-hover: "#00615D"
  primary-active: "#00534F"
  on-primary: "#FFFFFF"
  accent-text: "#006F6B"
  accent-soft: "#D4F3F0"
  selected: "#CEEEEB"
  on-selected: "#00504D"
  surface: "#FAFAFA"
  on-surface: "#101010"
  surface-ground: "#F2F2F2"
  surface-raised: "#FFFFFF"
  surface-overlay: "#FFFFFF"
  surface-popover: "#FFFFFF"
  text-soft: "#3C3C3C"
  text-muted: "#676767"
  divider: "#E0E0E0"
  control-border: "#C2C2C2"
  destructive: "#AD2A1E"
  destructive-hover: "#9A2016"
  destructive-active: "#87160D"
  on-destructive: "#FFFFFF"
  destructive-soft: "#FEF1EF"
  success: "#1C6B3F"
  warning: "#855000"
  info: "#2B4A80"
  highlight: "#FFE38A"
  subtle-fill: "#ECEEEE"
  backdrop: "#14171766"
typography:
  title-lg:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.17
  title-md:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
  title-sm:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.33
  headline-md:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
  body-lg:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  body-md-plex:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  body-sm:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.38
  reading:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.75
  label-md:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
  label-sm:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.5
  code-sm:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, Liberation Mono, monospace"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.38
spacing:
  hairline: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  section: 32px
  control-xs: 28px
  control-sm: 32px
  control-md: 36px
  touch-target: 44px
  pad-xs: 10px
  pad-sm: 12px
  pad-md: 16px
  row-height: 40px
  row-pad: 10px
rounded:
  l1: 4px
  l2: 6px
  l3: 10px
  full: 9999px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.l2}"
    padding: "{spacing.pad-md}"
    height: "{spacing.control-md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.l2}"
    padding: "{spacing.pad-md}"
    height: "{spacing.control-md}"
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
    textColor: "{colors.on-primary}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.l2}"
    padding: "{spacing.pad-md}"
    height: "{spacing.control-md}"
  button-secondary:
    backgroundColor: "{colors.subtle-fill}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.l2}"
    padding: "{spacing.pad-md}"
    height: "{spacing.control-md}"
  button-ghost:
    textColor: "{colors.text-soft}"
    typography: "{typography.label-md}"
    rounded: "{rounded.l2}"
    padding: "{spacing.pad-md}"
    height: "{spacing.control-md}"
  button-destructive:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.on-destructive}"
    typography: "{typography.label-md}"
    rounded: "{rounded.l2}"
    padding: "{spacing.pad-md}"
    height: "{spacing.control-md}"
  button-destructive-hover:
    backgroundColor: "{colors.destructive-hover}"
    textColor: "{colors.on-destructive}"
  button-destructive-active:
    backgroundColor: "{colors.destructive-active}"
    textColor: "{colors.on-destructive}"
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.l2}"
    padding: "{spacing.pad-sm}"
    height: "{spacing.control-md}"
  input-error:
    backgroundColor: "{colors.destructive-soft}"
    textColor: "{colors.destructive}"
    rounded: "{rounded.l2}"
  checkbox-checked:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.l1}"
  segment-thumb:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.l3}"
    padding: "{spacing.pad-md}"
    height: "{spacing.control-md}"
  label-pill:
    backgroundColor: "{colors.subtle-fill}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.l2}"
    padding: "{spacing.sm}"
  key-hint:
    textColor: "{colors.text-muted}"
    typography: "{typography.label-sm}"
  menu:
    backgroundColor: "{colors.surface-popover}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.l3}"
    padding: "{spacing.xs}"
  menu-item-highlighted:
    backgroundColor: "{colors.surface-ground}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.l2}"
    padding: "{spacing.sm}"
    height: "{spacing.control-md}"
  overlay-card:
    backgroundColor: "{colors.surface-overlay}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.l3}"
    padding: "{spacing.lg}"
  tooltip:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.l2}"
    padding: "{spacing.sm}"
  toast:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.l3}"
    padding: "{spacing.lg}"
  calendar-day-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.l2}"
    height: "{spacing.control-sm}"
  accent-label:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-text}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.l2}"
  selection-row:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.on-selected}"
    typography: "{typography.body-md}"
    rounded: "{rounded.l2}"
  backdrop:
    backgroundColor: "{colors.backdrop}"
  description:
    textColor: "{colors.text-muted}"
    typography: "{typography.body-md}"
  control-boundary:
    backgroundColor: "{colors.control-border}"
    size: 1px
  separator:
    backgroundColor: "{colors.divider}"
    size: 1px
  status-success:
    textColor: "{colors.success}"
  status-warning:
    textColor: "{colors.warning}"
  status-info:
    textColor: "{colors.info}"
  status-match:
    backgroundColor: "{colors.highlight}"
---

# Sigrid UI

## Overview

Shared design system of the owner's apps: Ark UI behaviour, Park UI form, theme-engine colours (example values below), rules R1 to R14 in `x-zsd.preferences`.

Follow the [familiar interaction defaults](docs/patterns.md#familiar-interaction-defaults) when building and reviewing screens. They apply across Sigrid apps and use its shared components, tokens and motion preferences.

### Implementation

Read `docs/component-inventory.md` and `docs/tokens.css` before a UI change; `npm run showcase` shows every state.

## Colors

- `primary`: Solid fills with text. The label holds APCA |Lc| 65 and WCAG 4.5:1 at rest, on hover and when pressed.
- `primary-hover`: `primary` on hover.
- `primary-active`: Opaque pressed `primary`.
- `on-primary`: Text on `primary`, hover and pressed.
- `accent-mark`: Borderless accent graphics (3:1, opaque hover/pressed).
- `accent-text`: Today, unread, add actions and focus ring.
- `accent-soft`: Tint behind accent text.
- `selected`: Current selection, one tint per view.
- `on-selected`: Text on `selected`.
- `surface`: Page and outline buttons.
- `on-surface`: Body text, checked boxes, tooltip and toast surface.
- `surface-ground`: Sunken chrome: sidebar, lanes, segment track, code blocks.
- `surface-raised`: Raised surfaces: cards, inputs, metrics, attachments, segment thumb.
- `surface-overlay`: Modal panels: dialogs, sheets, command palette. Narrow `cover` sheets stay on `surface`.
- `surface-popover`: Menus, select lists, popovers, date cards, dragged tiles.
- `text-soft`: Secondary text and ghost button label.
- `text-muted`: Placeholders, descriptions, metadata and key hints (4.5:1).
- `divider`: Decorative lines and default outline button edge.
- `control-border`: Outline fields, checkboxes, radios and switches (3:1).
- `destructive`: Destructive text and invalid borders.
- `destructive-hover`: Opaque hover `destructive`.
- `destructive-active`: Opaque pressed `destructive`.
- `on-destructive`: Text on `destructive`, hover and pressed.
- `destructive-soft`: Field error box and invalid chip.
- `subtle-fill`: Quiet fills: secondary button, pills, chips (6% ink over `surface`).
- `backdrop`: Dim surface behind modal overlays (`BACKDROP`, 40% drop).

### Data colours

Engine provides eighteen user colours and eight label pairs, shown as `x-zsd.icons.dot` dots (3:1).

## Typography

- `title-lg`, `title-md`, `title-sm`: Page, section and card titles.
- `headline-md`: Dialog, sheet and empty-state titles.
- `body-lg`: Coarse-pointer body text and fields (`pointer-coarse:text-base`), so iOS never zooms.
- `body-md`: Body text, menu items and fields with a fine pointer.
- `body-md-plex`: The same interface role in the bundled IBM Plex Sans, selected explicitly through `applyFont`.
- `body-sm`: Dates and counts beside a title.
- `reading`: Long text in `Prose` or article Markdown, in a `Column width="prose"`.
- `label-md`: Button and segment labels.
- `label-sm`: Badges, key hints, tooltips and section labels.
- `code-sm`: Inline code (`font-mono`).

Instrument Sans is bundled in normal and italic for Latin and extended Latin. Inter and the platform sans-serif supply missing glyphs. `applyFont` sets the interface face for a scope. `applyHeadingFont` overrides its heading role. Page titles balance across lines. Compact rows can truncate with the full name available.

Use weight 400 for body and reading, 500 for titles and control labels, and 600 for emphasis. Bold tabs can use 700. Use tabular numbers for counts.

Treat an interface label and its icon as one element. Use the component's text role and the shared icon stroke. A `label-md` label beside a `size-md` icon is the reference pairing. Review it at the rendered size when changing an interface font or weight. See [Iconography](#iconography).
Set an optional `iconStroke` through `applyFont` to match a different interface face. The shared stroke defaults to 1.5px and keeps its width as the icon changes size.

## Layout

Spacing steps `xs` to `section`; controls `control-md` (dense `control-sm`, `control-xs`); inner `pad-md`, `pad-sm`, `pad-xs`, `hairline`; rows `row-height`, `row-pad`. `x-zsd.density` holds compact and large.

### Responsive behavior

Below `x-zsd.breakpoints.md` the sidebar is a drawer and pickers open as bottom sheets. Coarse pointers lift rows, fields and pickers to `touch-target`, keep `touch-target` hit areas, and set body text and fields to `body-lg`. Controls react on touchdown without callout; active-tab taps scroll to top; phone hides key hints.

## Elevation & Depth

Five monotonic levels: `surface-ground`, `surface`, `surface-raised`, `surface-overlay`, `surface-popover`. Light climbs to `L 1.000`, dark to `L 0.285`. Never place `surface-ground` or `Card` inside a raised card (`surface-nesting`). Raised surfaces use shadows (`1px solid CanvasText` in `forced-colors`); inputs and outline buttons use borders.

- `xs`: segment thumb, cards, field groups, preview tiles, metrics.
- `sm`: tooltips, graph nodes.
- `md`: menus, select lists, chart tooltips.
- `lg`: dialogs, sheets, popovers, toasts.
- `float`: dragged items.

## Shapes

- `l1`: Inner control parts: checkbox, chip, select item, bold segment item.
- `l2`: Controls and inner items: buttons, fields, selects, badges, menu items, tooltips, nested cards.
- `l3`: Unpadded containers, the segment track (its items take the same curve less the track's 2px inset), attached sheet corners.
- `full`: Avatars, dots, radios and switches only.

Padded containers compute concentric corners (capped above `l3`) in `src/styles/theme.css`; checkbox keeps `l1`, `--radius-check` defaults to `full`.

## Components

### Card

`Card` uses `surface-raised` (`xs` shadow, no border); use spacing or `Separator` inside, never `surface-ground` or nested cards. Use `PreviewCard` for gallery tiles.

### Button

Use `button-primary` for the one solid action (`button-primary-hover`, `button-primary-active`), `button-outline` or `button-secondary` for others, `button-ghost` for the weakest, `button-destructive` (`-hover`, `-active`) to delete. Disabled dim to 50% and ignore pointers.

With `loading`, buttons keep size and focus, ignore clicks, show `loadingText` or dim to 70%. No spinner.

### Input

Use `input` with a visible label; an error is the `input-error` box under it. Selects, comboboxes, date fields and chips share its border and height (`touch-target` on coarse pointers). Dense mobile forms group quiet borderless controls in `FieldGroup` (`surface-raised`, `xs` shadow, `separator` rows). In a row with its name beside it every value ends at the row's end: a field's text, a picker's choice, and a list of labels with its chips and its text box.

### Select

With `invalid` the border is `destructive`; `disabled` drops to half opacity. Pickers open as bottom sheets on phones.

### Checkbox

Use `checkbox-checked` for the checked and indeterminate boxes, the radio dot and the switch when on.

### Segment

Use `segment-thumb` for the chosen item of a single-choice group. The track holds its items 2px inside its hairline, so the thumb lies in the track and never reaches over its edge, and the thumb is the one mark of the choice: no line under it. In an inline row of a form the items take a field's side padding, so the group stays on the row's line. The thumb slides only with `animated`. If `tabs` is bold the chosen item and the chosen view take weight 700 and the accent.

### Label

Use `label-pill` for a user label, with a dot in its colour.

### Accent

Use `accent-label` only for today or unread state.

### Selection

Use `selection-row` with medium text and a slim accent bar for the chosen row; hover takes a share of that tint.

### Description

Use `description` for the sentence under a title.

### Control

Use `control-boundary` as the border of checkboxes and radios, `separator` as that of inputs, selects and outline buttons.

### Separator

Use `separator` for decorative lines between groups.

### Key

Use `key-hint` after an action label. Inside a filled button the hint takes the button text colour.

### Menu

Use `menu` for menus and select lists, and `menu-item-highlighted` for the item under the pointer or keyboard. Put destructive items last, after a separator.

### Overlay and backdrop

Use `overlay-card` (`L3`) for dialogs, sheets, command palette, `menu` (`L4`) for menus, selects, popovers, and `backdrop` behind modals.
Desktop overlays mount below the title bar; each layer reserves dim surface, panel and tooltip slots, while notices use their own layer.

### Tooltip

Use `tooltip` to repeat the name of an icon-only button. A control can also show brief feedback in the same anchored surface when it announces the feedback separately.

### Toast

Use `toast` for the result of an action. Undo and quick choices sit in the toast. Choose `stack-up`, `stack-down` or `stack-flat` to show the newest notice with the edges of older ones. Hover or press the count to open the stack. Escape folds it back.

### Status

Pair `success`, `warning`, `info` or `destructive` with a word; a badge tone adds a `x-zsd.icons.dot-sm` dot. Progress ends `success` or `destructive`. `highlight` marks hits.

### Sound and speech

A recording's wave is its track: the part played is `accent`, the rest quiet. A transcript marks the passage spoken now as the selection; a speaker's colour is a dot. Dictated words are `ink` once settled and muted while they may change. Waves follow live data only, never a loop.

### Calendar

Use `calendar-day-selected` for the chosen day. Today is a short `accent-text` dash under the number.

## Do's and Don'ts

- Do keep one primary action (R3) and monotonic elevation (R4).
- Do compose screens with Sigrid components (`own-class`).
- Do give navigation icons (R6) and keep shared controls still (R14).
- Keep a recognizable reference when the context changes. Preserve the order people use to find an item, the labels
  they use to identify it, or the scale they use to compare values. Choose the reference that serves the task.
- Do write plain key hints (R5).
- Do not add colours by hand.

## Motion

`MotionProvider` enables motion, `animated` overrides it, `MotionChoice` tunes it. Gestures track 1:1 on the calm spring; reversals keep state/focus; reduced motion is instant. See [Motion patterns](docs/motion.md).

## Iconography

Use `SIGRID_ICONS` (R6) or another official pack via root `IconProvider`. Sigrid ships four originals (Oni, Neo-Tokyo, Section 9, Intaglio) and five shadcn packs (Lucide, Tabler, Phosphor, Hugeicons, Remix). Size icons with `x-zsd.icons` (`size-md` controls, `size-sm` dense rows) on the shared non-scaling stroke. Name icon-only buttons and keep an empty slot where a row lacks an icon.

Match the apparent weight of the icon to the adjacent text. Review the pair at its rendered size in light and dark. Judge the shape and density of the drawing as well as the thickness of its lines. Correct an unbalanced glyph in the shared set so every app gets the correction. Reserve the heavier check for completion and selected-choice feedback.

## Imagery

Crop thumbnails square with empty alt text because the row names them. A `Thumbnail` can show a blurred image preview in the same frame while its full image loads. This blur applies to image content only.

## Accessibility

Every control shows the `x-zsd.accessibility` ring (toast text colour in toasts). Text holds 4.5:1; focus rings and outline field, checkbox, radio and switch borders hold 3:1. Text or an icon identifies outline buttons; strong `controls` raises them to 3:1. Hidden inputs show focus via their label.

### Review checks

Open items stay in `x-zsd.unresolved`; deviations from Ark or Park UI live in `docs/component-inventory.md`.
