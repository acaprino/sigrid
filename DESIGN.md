---
version: alpha
name: Sigrid UI
description: Shared design system of the owner's apps, ADHD first. Neutral surfaces, one guiding accent, and one spot colour for immediate attention.
x-zsd:
  profile: "0.1"
  kind: project
  source:
    method: hybrid
    captured: 2026-12-07
    paths:
      - src/styles/theme.css
      - src/theme-engine.ts
      - src/theme-catalog.ts
      - src/styles/fonts.css
      - src/internal/motion-registry.ts
      - src/internal/media.ts
      - src/layout/app-shell.tsx
      - src/primitives
      - src/components
      - src/layout
      - src/assemblies
      - src/internal
      - docs/tokens.css
      - docs/reference.md
      - agents/catalog.json
      - showcase
  review:
    status: draft
  intent:
    audience: People who use the owner's apps (to-do, mail and more), many with ADHD.
    primary-task: Find, read and act on items with one clear action at a time.
    character: ADHD first. Neutral surfaces, one accent, Park UI controls, calm gesture-only motion.
    density: "compact, normal (default), large"
    theme: light and dark over BASE_THEME; apps derive palettes from one colour
    references:
      - "Ark UI 5.39.3: behaviour, anatomy, keyboard."
      - "Park UI 102769c: sizes, variants, states, radius, shadows."
      - "Owner rules R1-R14 through 2026-12-07 (BASE_THEME, 600 headings, glass default, hairline borders, 90-340ms motion)."
  preferences:
    must-use:
      - "R1: chosen row uses calm selection tint, medium text, slim accent-mark bar; one tint per view."
      - "R2: accent marks primary/add actions, selection, checked controls, main icons, progress, focus; spot marks today/unread; rest neutral."
      - "R3: one solid primary button per screen or overlay; none inside menus; red only to delete."
      - "R4: borders on inputs and outline buttons; shadows on raised surfaces; monotonic elevation, no nested cards."
      - "R5: counts on actionable nav rows only; 12px key hints (caps if boxed), hidden on phones."
      - "R6: nav rows, headings, menu items, settings groups carry a Sigrid icon or empty slot, weight-matched."
      - "R7: soft 4/6/10px default (square 0/0/0, sharp 2/4/6, round 6/10/14), concentric corners; 4px grid; heights 36/32/28px; icons 16/14px at 1.5; weights 400/500/600."
      - "R8: 2px accent focus ring, 2px offset, >=3:1 on every control."
      - "R9: accent text >=4.5:1 on all page surfaces (step 12 when step 11 falls short)."
      - "R10: user data colours appear as 8px dots."
      - "R11: default tone Balanced; Calm/Balanced/Vivid shift accents, marks and charts via data-tone, never surfaces."
      - "R12: toasts stack up to ten; Z outside text fields undoes in reverse order."
      - "R13: settings/inspectors <=5 choices; rest in closed Disclosure."
      - "R14: shared controls keep their place across views, especially on phones."
    must-avoid:
      - Side rails and accent bars on cards or fields.
      - Border and shadow on the same element.
      - Sunken `surface-ground` fills or nested `Card` in raised cards.
      - Hand-rolled surface classes where Sigrid ships a component.
      - Key hints as boxes unless `keys` is boxed.
      - Decorative sparkles, bolts or info icons.
      - Gradients.
      - Blur on interface surfaces or glass outside `ThemeDef.material`.
      - Emoji in the interface (R6).
      - Looping animation except loading skeletons.
      - Colour values outside the theme engine.
      - Data colours as filled blocks.
      - Page duplicating sidebar; underlined `link` buttons outside prose.
    preserve:
      - "Controls: 36px normal (32 compact, 40 large), 14px text; light sidebar and glass material default."
      - "Fields, checkboxes, radios, switches and sliders use control-border (1.65:1 hairline; 3:1 when controls strong)."
      - "Motion: registry movements (90-340ms), custom cubic-beziers, calm/lively springs, gesture/live-data only."
      - "Colours: engine only (colorTheme neutral), opaque pressed tokens."
      - "Coarse pointer: >=44px rows and hit areas, >=36px controls, body-lg text/fields, phone bottom sheets."
      - "R10 exception: colour picker uses 24px swatches; part `color` prop overrides accent."
      - "Font system: Instrument Sans default; platform monospace for code."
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
      - src/internal/NeoTokyoIcons/index.tsx
      - src/internal/DreamdiverIcons/index.tsx
      - src/internal/Section9Icons/index.tsx
      - src/internal/XioxIcons/index.tsx
      - src/internal/LucideIcons/index.tsx
      - src/internal/TablerIcons/index.tsx
      - src/internal/PhosphorIcons/index.tsx
      - src/internal/HugeiconsIcons/index.tsx
      - src/internal/RemixIcons/index.tsx
    checks: design-check.config.json
  unresolved:
    - "The 12-step Park and Radix palettes are the target; the engine computes roles in OKLCH, with no step names."
    - "Measurements at phone widths are not recorded."
  layout:
    content-max: 1152px
    viewport-min: 320px
  breakpoints:
    md: 860px
    shell-drawer: 620px
    shell-sidebar: 850px
    shell-inspector: 1000px
    short-height: 500px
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
    duration-faster: 90ms
    duration-fast: 140ms
    duration-normal: 190ms
    duration-large: 280ms
    duration-peak: 340ms
    easing-enter: "cubic-bezier(0.16,1,0.3,1)"
    easing-exit: "cubic-bezier(0.4,0,1,1)"
    easing-move: "cubic-bezier(0.22,1,0.36,1)"
    spring-calm: "stiffness 460, damping 36, mass 0.9 (265ms)"
    spring-lively: "stiffness 520, damping 30, mass 0.9 (318ms)"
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
        primary: "#DEDEDE"
        primary-hover: "#CFCFCF"
        primary-active: "#C2C2C2"
        on-primary: "#070707"
        accent-mark: "#DEDEDE"
        accent-mark-hover: "#CFCFCF"
        accent-mark-active: "#C2C2C2"
        on-accent-mark: "#070707"
        accent-text: "#DEDEDE"
        accent-soft: "#1B1B1B"
        spot: "#DEDEDE"
        on-spot: "#070707"
        spot-soft: "#1B1B1B"
        spot-text: "#DEDEDE"
        selected: "#222222"
        on-selected: "#F2F2F2"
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
        destructive: "#FF8A7B"
        destructive-hover: "#FFA395"
        destructive-active: "#FFB9AF"
        on-destructive: "#101010"
        destructive-soft: "#3D2420"
        success: "#8DE0AE"
        success-soft: "#1C3326"
        warning: "#F0B85A"
        warning-soft: "#3A2C12"
        info: "#9DB8EA"
        info-soft: "#2C3547"
        highlight: "#4F3F08"
        subtle-fill: "#232525"
        backdrop: "#06060666"
colors:
  primary: "#1F1F1F"
  primary-hover: "#303030"
  primary-active: "#3D3D3D"
  on-primary: "#FFFFFF"
  accent-mark: "#1F1F1F"
  accent-mark-hover: "#303030"
  accent-mark-active: "#3D3D3D"
  on-accent-mark: "#FFFFFF"
  accent-text: "#1F1F1F"
  accent-soft: "#EFEFEF"
  spot: "#1F1F1F"
  on-spot: "#FFFFFF"
  spot-soft: "#EFEFEF"
  spot-text: "#1F1F1F"
  selected: "#E8E8E8"
  on-selected: "#161616"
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
  destructive-hover: "#9D170D"
  destructive-active: "#8F0300"
  on-destructive: "#FFFFFF"
  destructive-soft: "#FEF1EF"
  success: "#1C6B3F"
  success-soft: "#EEF8F1"
  warning: "#855000"
  warning-soft: "#FDF4E3"
  info: "#2B4A80"
  info-soft: "#E1E6ED"
  highlight: "#FFE38A"
  subtle-fill: "#ECEEEE"
  backdrop: "#10101066"
typography:
  reading-title-lg:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.1
  reading-title-sm:
    fontFamily: "Instrument Sans, Inter, system-ui, sans-serif"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 1.2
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
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
    textColor: "{colors.on-primary}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
  button-secondary:
    backgroundColor: "{colors.subtle-fill}"
    textColor: "{colors.on-surface}"
  button-ghost:
    textColor: "{colors.text-soft}"
  button-destructive:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.on-destructive}"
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
    backgroundColor: "{colors.accent-mark}"
    textColor: "{colors.on-accent-mark}"
    rounded: "{rounded.l1}"
  checkbox-checked-hover:
    backgroundColor: "{colors.accent-mark-hover}"
    textColor: "{colors.on-accent-mark}"
  checkbox-checked-active:
    backgroundColor: "{colors.accent-mark-active}"
    textColor: "{colors.on-accent-mark}"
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
    rounded: "{rounded.l2}"
  overlay-card:
    backgroundColor: "{colors.surface-overlay}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.l3}"
    padding: "{spacing.lg}"
  tooltip:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.l2}"
  toast:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    rounded: "{rounded.l3}"
    padding: "{spacing.lg}"
  calendar-day-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.l2}"
    height: "{spacing.control-sm}"
  accent-link:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-text}"
  accent-label:
    backgroundColor: "{colors.spot-soft}"
    textColor: "{colors.spot-text}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.l2}"
  accent-spot:
    backgroundColor: "{colors.spot}"
    textColor: "{colors.on-spot}"
    rounded: "{rounded.full}"
  selection-row:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.on-selected}"
    rounded: "{rounded.l2}"
  backdrop:
    backgroundColor: "{colors.backdrop}"
  description:
    textColor: "{colors.text-muted}"
  control-boundary:
    backgroundColor: "{colors.control-border}"
    size: 1px
  separator:
    backgroundColor: "{colors.divider}"
    size: 1px
  status-success:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success}"
  status-warning:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning}"
  status-info:
    backgroundColor: "{colors.info-soft}"
    textColor: "{colors.info}"
  status-match:
    backgroundColor: "{colors.highlight}"
---

# Sigrid UI

## Overview

Shared design system for the owner's apps: Ark UI behaviour, Park UI form, `BASE_THEME` baseline values above, rules R1 to R14 in `x-zsd.preferences`.

Follow [familiar interaction defaults](docs/patterns.md#familiar-interaction-defaults) across Sigrid apps.

### Taxonomy

Sigrid is component-first: `ground` holds tokens (primitives in token-first systems); `primitives` exports atomic UI controls ([reference](docs/reference.md)).

### Implementation

Read `agents/catalog.json` and `docs/tokens.css` before a UI change; `npm run showcase` shows every state.

## Colors

- `primary`, `primary-hover`, `primary-active`, `on-primary`: Solid button fill and label (APCA |Lc| 65, WCAG 4.5:1).
- `accent-mark`, `accent-mark-hover`, `accent-mark-active`, `on-accent-mark`: Borderless accent graphics (`Checkbox`, `Switch`, `RadioGroup`, progress, charts; 3:1).
- `accent-text`, `accent-soft`: Add actions, links, focus ring (4.5:1) and soft accent tint.
- `spot`, `on-spot`, `spot-mark`, `spot-soft`, `spot-text`: Attention colour for today, unread and due (4.5:1 fill; 3:1 mark).
- `selected`, `on-selected`: Active row tint and ink; one tint per view.
- `surface`, `on-surface`, `surface-ground`, `surface-raised`, `surface-overlay`, `surface-popover`: Monotonic surfaces and body ink.
- `text-soft`, `text-muted`: Secondary text, metadata and key hints (4.5:1).
- `divider`, `control-border`: Hairlines (`divider`) and control borders (`control-border`, 1.65:1 at rest; 3:1 when `controls` is `strong`).
- `destructive`, `destructive-hover`, `destructive-active`, `on-destructive`, `destructive-soft`: Destructive actions, invalid borders and errors.
- `success`, `success-soft`, `warning`, `warning-soft`, `info`, `info-soft`, `highlight`: Status pairs and match highlight.
- `subtle-fill`, `backdrop`: Neutral fills and modal dim surface (`BACKDROP`, 40% drop).

### Data colours

Engine supplies eighteen user dots (`x-zsd.icons.dot`, 3:1), eight label pairs and four harmony slots (`--color-harmony-1..4`).

## Typography

- `reading-title-lg`, `reading-title-sm`: Article headlines (`ArticleHeader`, large `Prose`) and hero figures (`Metric`, `ProgressRing`).
- `title-lg`, `title-md`, `title-sm`, `headline-md`: Page, section, card and dialog titles.
- `body-lg`: Coarse-pointer body text and fields (`pointer-coarse:text-base`).
- `body-md`, `body-md-plex`: Fine-pointer body text in Instrument Sans or bundled IBM Plex Sans.
- `body-sm`, `reading`: Compact metadata (`body-sm`) and long prose (`reading` in `Column width="prose"`).
- `label-md`, `label-sm`, `code-sm`: Control labels, badges, key hints and inline code (`font-mono`).

Sigrid bundles Instrument Sans with Inter and system sans fallback. `applyFont` sets the interface face and `iconStroke`; `applyHeadingFont` overrides headings.

Use 400 for body/reading, 500 for control labels, 600 for titles/emphasis, 700 for bold tabs, and tabular numbers for counts. Pair `label-md` with `size-md` icons on the shared stroke.

## Layout

Spacing runs `xs` to `section`; controls use `control-md/sm/xs` and `pad-md/sm/xs`; rows use `row-height` and `row-pad`. `x-zsd.density` defines compact and large presets.

### Responsive behavior

`AppShell` measures its width: drawer below `shell-drawer`, rail up to `shell-sidebar`, full above; inspector docks from `shell-inspector`.

Media queries use `md` for phone sheet pickers and `short-height` for compact bars. Coarse pointers lift rows/hit areas to `touch-target` and text to `body-lg`.

## Elevation & Depth

Five monotonic levels: `surface-ground`, `surface`, `surface-raised`, `surface-overlay`, `surface-popover`. Never nest `surface-ground` or `Card` inside raised cards (`surface-nesting`). Raised surfaces use shadows (`1px solid CanvasText` in `forced-colors`); fields and outline buttons use borders.

- `xs`: Segment thumb, cards, field groups, preview tiles, metrics.
- `sm`: Tooltips, graph nodes.
- `md`: Menus, select lists, chart tooltips.
- `lg`: Dialogs, sheets, popovers, toasts.
- `float`: Dragged items.

## Shapes

- `l1`: Checkbox, chip, select item, bold segment item.
- `l2`: Buttons, fields, selects, badges, menu items, tooltips.
- `l3`: Unpadded containers, segment track (inset by `hairline`), attached sheets.
- `full`: Avatars, dots, radios and switches only.

Themes choose `square`, `sharp`, `soft` (default), `round`, or `ThemeDef.radii`. Padded containers compute concentric corners with `--radius-nest`.

## Components

### Card

`Card` uses `surface-raised` (`xs` shadow, no border); use `PreviewCard` for tiles.

### Button

Use `button-primary` (`-hover`, `-active`) for one solid action, `button-outline`/`button-secondary`/`button-ghost` for others, `button-destructive` to delete. `loading` keeps size and focus without a spinner.

### Input

Use `input` with a label and `input-error` below. Group mobile fields in `FieldGroup`; align inline values to the end.

### Select

`invalid` draws a `destructive` border; `disabled` dims to half opacity. Phone pickers use bottom sheets.

### Checkbox

Use `checkbox-checked` (`accent-mark`, `-hover`, `-active`) for checked/indeterminate boxes, radio dots and switches.

### Segment

Use `segment-thumb` inset by `hairline`. Slide only with `animated`; bold `tabs` use 700 and accent.

### Label

Use `label-pill` with an `x-zsd.icons.dot` dot.

### Accent

Use `accent-link` for accent text; use `accent-label` and `accent-spot` only for today or unread.

### Selection

Use `selection-row` with medium text and an `accent-mark` bar.

### Description

Use `description` under a title.

### Control

Use `control-boundary` for fields, checkboxes, radios, switches and sliders; `separator` for outline buttons unless `controls` is `strong`.

### Separator

Use `separator` between groups.

### Key

Use `key-hint` after labels; inherit colour inside filled buttons.

### Menu

Use `menu` and `menu-item-highlighted`; menus hold no solid buttons; put destructive items last after a separator.

### Overlay and backdrop

Use `overlay-card` (`L3`) for modals, `menu` (`L4`) for popovers, `backdrop` behind modals below desktop title bars.

### Tooltip

Use `tooltip` for icon-only button names or brief feedback.

### Toast

Use `toast` for results and Undo (`stack-up`, `stack-down`, `stack-flat`).

### Status

Pair `status-success`, `status-warning`, `status-info` or `destructive` with words; `status-match` marks hits.

### Sound and speech

Play waves in `accent`; mark transcript speech as selection and speakers with dots. Dictated words use `on-surface` once settled and `text-muted` while they can change.

### Calendar

Use `calendar-day-selected` for the chosen day and a `spot` dash for today.

## Do's and Don'ts

- Do keep one primary action (R3) and monotonic elevation (R4).
- Do compose screens with Sigrid components (`own-class`).
- Do give navigation icons (R6) and keep shared controls still (R14).
- Do keep a recognizable reference across view changes. Preserve item order, identifying labels, or comparison scales.
- Do write plain key hints (R5).
- Do not add colours by hand.

## Motion

`MotionProvider` enables motion, `animated` overrides it and `MotionChoice` tunes presets (`premium`, `calm`, `quiet`). Gestures track 1:1 on the calm spring; reduced motion is instant. See [Motion patterns](docs/motion.md).

## Iconography

Use `NEOTOKYO_ICONS` (default, R6) or another official pack via root `IconProvider` (four originals, five shadcn packs). Size icons with `x-zsd.icons` on the shared stroke, name icon-only buttons, and weight-match adjacent text.

## Imagery

Crop thumbnails square with empty alt text when the row names them. `Thumbnail` can show a blurred preview while loading.

## Accessibility

Every control shows the `x-zsd.accessibility` ring (3:1). Text holds 4.5:1; focus rings and `accent-mark` hold 3:1. Resting `control-border` is a 1.65:1 hairline (`3:1` when `controls` is `strong`). Hidden inputs show focus via their label.

### Review checks

Open items stay in `x-zsd.unresolved`; historical 2026-11-20 notes live in `docs/component-inventory.md`.
