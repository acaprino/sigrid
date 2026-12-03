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
      - "Revisions: 2026-11-20 (R1/R2/R6, Vivid); 2026-11-30 (five depths, shadows, radii); 2026-12-02 (bright light, APCA 65, Five Tests, springs); 2026-12-03 (monotonic elevation, raised Card, PreviewCard, surface guard)."
  preferences:
    must-use:
      - "Identity: calm neutral surfaces, one accent for action/state, red only for danger."
      - "R1: chosen list/nav row uses selection tint, stronger text and short accent bar; one tint per view."
      - "R2: accent marks primary/add actions, selection, checked controls, main-view icons, progress and focus; the spot colour (derived or app's own) marks today and unread; everything else stays neutral."
      - "R3: one solid primary button per screen, solid red only to delete; other actions outline or ghost."
      - "R4: borders on inputs and outline buttons; shadows on raised surfaces; monotonic elevation without sunken fills or nested cards."
      - "R5: tabular counts (pills on nav rows); plain 12px key hints (caps if boxed), hidden on phones."
      - "R6: every nav row, section heading, menu item and settings group has a Sigrid icon or empty slot."
      - "R7: radii 2/4/6px (`soft` 4/6/10, `round` 6/10/14), concentric on padded containers (max twice `l3`); round only for avatars, dots, switches; 4px grid; heights 36/32/28px (compact 32/28/24; large 40/36/32); icons 16/14px; weights 400/500/600 (700 if bold tabs)."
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
      - Blur, or glass without `material`.
      - Emoji in the interface (R6).
      - Looping animation, except loading skeletons.
      - Colour values outside the theme engine.
      - Data colours as filled blocks.
    preserve:
      - "Park UI controls: 36px normal (40px large), 14px text; light sidebar default, dark column optional."
      - "Outline fields and checkbox/radio/switch borders use the 3:1 control border. Outline buttons use the divider, or the control border when `controls` is strong."
      - "Toasts: inverted column (max 10, newest bottom, errors persist until closed)."
      - "Motion: named registry movements, Fluent 2 tweens, calm/lively springs, gesture/live-data only, works when off."
      - "Colours: engine only (Park/Radix 12-step target), with opaque pressed tokens (`primary-active`, `destructive-hover/active`)."
      - "Coarse pointer: >=36px controls in 44px target, >=44px rows, body-lg fields, instant touchdown, no callout."
      - "R10 exception: colour picker uses 24px filled swatches."
      - "A part takes the colour the app gives it (`color`); absent, the theme's."
      - "Overlay dim backdrop: drop colour at 40%."
      - "Three font roles: interface, titles (`applyHeadingFont`), inline code."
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
      - src/internal/sigrid-icons.tsx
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
    xs: "0 1px 2px #1417171A, 0 2px 5px #1417170F, 0 0 0 1px #14171714"
    sm: "0 1px 2px #14171717, 0 3px 8px #14171714, 0 0 0 1px #14171714"
    md: "0 1px 2px #14171714, 0 6px 14px #1417171A, 0 16px 32px #1417171A, 0 0 0 1px #14171717"
    lg: "0 2px 4px #14171714, 0 10px 20px #1417171F, 0 24px 48px #14171724, 0 0 0 1px #1417171A"
    float: "0 2px 4px #14171717, 0 12px 24px #14171724, 0 28px 56px #1417172E, 0 0 0 1px #1417171A"
    xs-dark: "0 1px 2px #05060673, inset 0 1px 0 #E3E5E51F, inset 0 0 0 1px #E3E5E512"
    sm-dark: "0 2px 6px #05060680, inset 0 1px 0 #E3E5E521, inset 0 0 0 1px #E3E5E514"
    md-dark: "0 2px 6px #05060666, 0 8px 20px #0506068C, inset 0 1px 0 #E3E5E529, inset 0 0 0 1px #E3E5E51A"
    lg-dark: "0 4px 12px #05060673, 0 16px 36px #050606A6, inset 0 1px 0 #E3E5E524, inset 0 0 0 1px #E3E5E517"
    float-dark: "0 6px 16px #05060680, 0 24px 48px #050606B3, inset 0 1px 0 #E3E5E529, inset 0 0 0 1px #E3E5E51A"
  motion:
    duration-press: 100ms
    duration-tooltip: 100ms
    duration-follow: 100ms
    duration-leave: 100ms
    duration-mark: 100ms
    duration-release: 150ms
    duration-turn: 150ms
    duration-popup: 150ms
    duration-slide: 150ms
    duration-land: 150ms
    duration-list: 200ms
    duration-row: 200ms
    duration-sheet: 200ms
    duration-toast: 200ms
    easing-enter: "cubic-bezier(0,0,0,1)"
    easing-exit: "cubic-bezier(.8,0,.78,1)"
    easing-move: "cubic-bezier(0.33,0,0.67,1)"
    tooltip-delay: 500ms
  icons:
    size-md: 16px
    size-sm: 14px
    dot: 8px
    dot-sm: 6px
    stroke: 1.75
    cap: round
  layers:
    frame-overlay: 40
    overlay: 50
    overlay-step: 3
    toasts: 1000
  density:
    compact: "controls 32/28/24px, pads 10/8/6px, row 32px, row-pad 4px"
    large: "controls 40/36/32px, pads 14/12/10px, row 48px, row-pad 12px"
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
        surface: "#151515"
        on-surface: "#E3E5E5"
        surface-ground: "#0E0E0E"
        surface-raised: "#1D1D1D"
        surface-overlay: "#242424"
        surface-popover: "#2A2A2A"
        text-soft: "#BCBEBE"
        text-muted: "#989A9A"
        divider: "#2F3232"
        control-border: "#6E7171"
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
  surface: "#F4F4F4"
  on-surface: "#141717"
  surface-ground: "#E9E9E9"
  surface-raised: "#FDFEFE"
  surface-overlay: "#FDFEFE"
  surface-popover: "#FDFEFE"
  text-soft: "#3B3E3E"
  text-muted: "#616464"
  divider: "#DEE0E0"
  control-border: "#87898A"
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
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.17
  title-md:
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
  title-sm:
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.33
  headline-md:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  body-lg:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  body-sm:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.38
  label-md:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
  label-sm:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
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
  pad-xs: 8px
  pad-sm: 10px
  pad-md: 12px
  row-height: 40px
  row-pad: 8px
rounded:
  l1: 2px
  l2: 4px
  l3: 6px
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
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.l2}"
    padding: "{spacing.md}"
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

Sigrid is the shared design system of the owner's apps. Ark UI supplies behaviour, Park UI recipes the form, the theme engine every colour. Apps pass their own themes; these values are examples. The owner rules R1 to R14 are in `x-zsd.preferences`.

### Implementation

Read `docs/component-inventory.md` and `docs/tokens.css` before a UI change; `npm run showcase` shows every state.

## Colors

- `primary`: Solid fills with text. Dark ink if APCA >= 60; else light, floor 65 (ADR-0003).
- `primary-hover`: `primary` under the pointer.
- `primary-active`: Opaque pressed `primary` on touchdown.
- `on-primary`: Text on `primary`, `primary-hover`, `primary-active`.
- `accent-mark`: Borderless accent graphics (controls, bars, dots, chart), always 3:1, with opaque hover and pressed steps.
- `accent-text`: Today, unread, add actions and focus ring.
- `accent-soft`: Accent tint behind accent text.
- `selected`: Current selection, one tint per view.
- `on-selected`: Text on `selected`.
- `surface`: Page, inputs and outline buttons.
- `on-surface`: Body text, checked boxes, tooltip and toast surface.
- `surface-ground`: Sunken chrome: sidebar, sheet ground, lanes, segment track, code blocks.
- `surface-raised`: Raised surfaces: cards, metrics, attachments, segment thumb.
- `surface-overlay`: Modal panels: dialogs, sheets, command palette, drawer inspector. Narrow `cover` sheets stay on `surface`.
- `surface-popover`: Menus, select lists, popovers, date cards, dragged tiles.
- `text-soft`: Secondary text and plain button label.
- `text-muted`: Placeholders, descriptions, metadata and key hints (4.5:1).
- `divider`: Decorative lines and the default edge of outline buttons.
- `control-border`: Outline fields, checkboxes, radio borders and switch tracks (3:1).
- `destructive`: Destructive text and invalid borders.
- `destructive-hover`: Opaque hover step of `destructive`.
- `destructive-active`: Opaque pressed step of `destructive`.
- `on-destructive`: Text on `destructive`, `destructive-hover`, `destructive-active`.
- `destructive-soft`: Field error box and invalid chip.
- `subtle-fill`: Quiet fills: secondary button, label pills, chips (`QUIET_CHIP`, 6% ink over `surface`).
- `backdrop`: Veil behind modal overlays (`BACKDROP`, 40% drop colour).

### Data colours

Eighteen user colours and eight label pairs come from the engine. Show them as dots of `x-zsd.icons.dot` size. Each dot keeps 3:1.

## Typography

- `title-lg`, `title-md`, `title-sm`: Page, section and card titles.
- `headline-md`: Dialog, sheet and empty-state titles.
- `body-lg`: Prose and coarse-pointer text fields (`pointer-coarse:text-base`) so iOS never zooms.
- `body-md`: Body text, menu items and desktop fields.
- `body-sm`: Dates and counts beside a title.
- `label-md`: Button and segment labels.
- `label-sm`: Badges, key hints, tooltips and section labels.
- `code-sm`: Inline code (`font-mono`).

Weights 400, 500 and 600 (700 only with bold tabs). Tabular numbers for counts.

## Layout

Spacing steps `xs` to `section`; controls `control-md` (dense `control-sm`, `control-xs`); inner `pad-md`, `pad-sm`, `pad-xs`, `hairline`; rows `row-height`, `row-pad`. `x-zsd.density` holds compact and large.

### Responsive behavior

Below `x-zsd.breakpoints.md` the sidebar is a drawer. Coarse pointers lift rows to `touch-target`, keep `touch-target` control hit areas, and set fields to `body-lg`. Controls react on touchdown without callout; active-tab taps scroll to top; phone hides key hints.

## Elevation & Depth

Five monotonic levels: `surface-ground`, `surface`, `surface-raised`, `surface-overlay`, `surface-popover`. Light climbs to `L 1.000`, dark to `L 0.285` with `on-surface` highlights. Never place `surface-ground` or a `Card` inside a raised card (`__sigridSurfaces`, `surface-nesting`). Raised surfaces use shadows (`1px solid CanvasText` in `forced-colors`); inputs and outline buttons use borders.

- `xs`: segment thumb, cards, preview tiles, metrics.
- `sm`: tooltips, graph nodes.
- `md`: menus, select lists, chart tooltips.
- `lg`: dialogs, sheets, popovers, toasts.
- `float`: dragged items.

## Shapes

- `l1`: Inner control parts: checkbox, chip, select item, bold segment item.
- `l2`: Controls and inner items: buttons, fields, selects, badges, menu items, tooltips, nested cards.
- `l3`: Unpadded containers: flush segment track, attached sheet corners.
- `full`: Avatars, dots, radios and switches only.

Padded containers compute concentric corners (`R_outer = R_inner + padding`, max `2 * l3`) in `src/styles/theme.css`. Checkbox keeps `l1`; `--radius-check` defaults to `full`.

## Components

### Card

`Card` uses `surface-raised` (`xs` shadow, no border); use spacing or `Separator` inside, never `surface-ground` or nested cards. Use `PreviewCard` for gallery tiles.

### Button

Use `button-primary` for the screen's one solid action (`button-primary-hover`, `button-primary-active`), `button-outline` or `button-secondary` for others, `button-ghost` for the weakest, `button-destructive` (`-hover`, `-active`) to delete. Disabled buttons dim to 50% and ignore pointers.

With `loading`, buttons keep size and focus, ignore clicks, show `loadingText` or dim to 70%. No spinner.

### Input

Use `input` with a visible label; an error is the `input-error` box under it. Selects, date fields and the chips field share its border and height.

### Select

With `invalid` the border is `destructive`. With `disabled` the select drops to half opacity.

### Checkbox

Use `checkbox-checked` for the checked and indeterminate boxes, the radio dot and the switch when on.

### Segment

Use `segment-thumb` for the chosen item of a single-choice group. The thumb slides only with `animated`. If `tabs` is bold the chosen item and the chosen view take weight 700 and the accent.

### Label

Use `label-pill` for a user label, with a dot in its colour.

### Accent

Use `accent-label` only for today or unread state.

### Selection

Use `selection-row` with stronger text and a short accent bar for the chosen row. Pointer hover takes a share of that tint.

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

Use `overlay-card` (`L3`) for dialogs, sheets and command palette, `menu` (`L4`) for menus, selects and popovers, and `backdrop` behind modal overlays.
The desktop shell's overlay host starts below the title bar. The dismissal stack assigns each mounted layer three positions, in order: backdrop, panel, and its tooltip. A new overlay takes the next layer so it can cover everything owned by the earlier one. Notices use the notice layer in the document that owns the window.

### Tooltip

Use `tooltip` to repeat the name of an icon-only button. It never holds new information.

### Toast

Use `toast` for the result of an action. Undo and quick choices sit in the toast; Esc does not close it.

### Status

Pair `success`, `warning`, `info` or `destructive` with a word; a badge tone adds a `x-zsd.icons.dot-sm` dot. Progress ends `success` or `destructive`. `highlight` marks hits.

### Calendar

Use `calendar-day-selected` for the chosen day. Today is a short `accent-text` dash under the number.

## Do's and Don'ts

- Do keep one primary action (R3) and monotonic elevation (R4).
- Do compose screens with Sigrid components only (`own-class`).
- Do give navigation an icon (R6) and keep shared controls still (R14).
- Do write plain key hints (R5).
- Do not add colours by hand.

## Motion

`MotionProvider` enables motion, `animated` overrides it, and `MotionChoice` tunes movements. Gestures track 1:1 on the calm spring; reversals keep state and focus; reduced motion is instant. See [Motion patterns](docs/motion.md).

## Iconography

Use Sigrid Icons (R6) with `x-zsd.icons` strokes (`size-md` in controls, `size-sm` in dense rows). Icon-only buttons carry a name and tooltip; rows without icons keep an empty slot.

## Imagery

Thumbnails crop square with empty alt text because the row names them.

## Accessibility

Every control shows the `x-zsd.accessibility` ring (toast text colour inside inverted toasts). Text holds 4.5:1 across themes. Focus rings and the boundaries that identify outline fields, checkboxes, radios and switches hold 3:1. Outline buttons are identified by their text or icon. Their decorative border also reaches 3:1 when `controls` is strong. Hidden inputs show focus via their label.

### Review checks

Open items stay in `x-zsd.unresolved`; deviations from Ark or Park UI live in `docs/component-inventory.md`.
