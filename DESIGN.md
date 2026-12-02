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
      - "Revisions: 2026-11-20 (R1/R2/R6, Vivid tone, toast undo, app-owned themes); 2026-11-23 (Lucide icons); 2026-11-30 (five depth levels, layered shadows, concentric nested radii); 2026-12-02 (optical corrections: hung quotation marks, optical centre, icon-side padding, tighter title lines; container radii capped at twice l3; baseline on the bright light ladder)."
  preferences:
    must-use:
      - "Identity: calm neutral surfaces, one accent for action/state, red only for danger."
      - "R1: chosen list/nav row uses selection tint, stronger text and short accent bar; one tint per view."
      - "R2: accent marks primary/add actions, selection, checked controls, main-view icons, progress and focus; the spot colour (worked out from the accent, or the app's own) marks today and unread; everything else stays neutral."
      - "R3: one solid primary button per screen, solid red only to delete; other actions outline or ghost."
      - "R4: inputs and outline buttons use a border; raised surfaces use a shadow."
      - "R5: tabular counts (pills on nav rows); plain 12px key hints (caps if boxed), hidden on phones."
      - "R6: every nav row, section heading, menu item and settings group has a Sigrid icon or empty slot."
      - "R7: radii 2/4/6px (`soft` 4/6/10, `round` 6/10/14), concentric on padded containers (`R_outer = R_inner + padding`, at most twice `l3`); round only for avatars, dots, switches; 4px grid; heights 36/32/28px (compact 32/28/24; large 40/36/32); icons 16/14px; weights 400/500/600 (700 if bold tabs)."
      - "R8: 2px accent focus ring, 2px offset (on border for fields), >=3:1 on every control."
      - "R9: accent text >=4.5:1 on all page surfaces (step 12 when step 11 falls short)."
      - "R10: user data colours appear as 8px dots."
      - "R11: default tone Vivid; Calm/Balanced/Vivid move accents, selection and marks, never surfaces."
      - "R12: toasts stack up to ten; Z outside text fields undoes in reverse time order."
      - "R13: settings show essential choices; extras sit in a closed Advanced fold."
      - "R14: shared controls keep their place across views, especially on phones."
    must-avoid:
      - Side rails and accent bars on cards or fields.
      - A border and a shadow on the same element.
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
      - "Checkbox/radio/switch borders >=3:1; fields and outline buttons use divider (3:1 if `controls` strong)."
      - "Toasts: inverted column (max 10, newest bottom, errors persist until closed)."
      - "Motion: named movements from one registry, Fluent 2 tweens, a calm spring and a lively one for rare moments, on gestures/live data, app-enabled, tuned by the person; works with motion off."
      - "Colours come only from the theme engine (Park/Radix 12-step target)."
      - "Coarse pointer: controls >=36px in 44px hit target; rows >=44px."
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
    tooltip: 45
    overlay: 50
    toasts: 70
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

- `primary`: Use for the fill of the one solid action, the chosen calendar day, progress and main-view icons.
- `primary-hover`: Use for the solid action under the pointer.
- `on-primary`: Use for text on `primary` and `primary-hover`.
- `accent-text`: Use for today, unread, add actions and the focus ring.
- `accent-soft`: Use for the accent tint behind accent text.
- `selected`: Use for the current selection, one tint per view.
- `on-selected`: Use for text on `selected`.
- `surface`: Use for the page, inputs and outline buttons.
- `on-surface`: Use for body text, checked boxes, the tooltip and the toast surface.
- `surface-ground`: Use for sunken chrome: sidebar, sheet ground, lanes, segment track and quiet cards.
- `surface-raised`: Use for raised surfaces: cards, metrics, attachments and the segment thumb.
- `surface-overlay`: Use for modal panels: dialogs, sheets, command palette and drawer inspector. Narrow `cover` sheets stay on `surface`.
- `surface-popover`: Use for menus, select lists, popovers, date cards and dragged tiles.
- `text-soft`: Use for secondary text and the label of the plain button.
- `text-muted`: Use for placeholders, descriptions, metadata and key hints. It keeps 4.5:1.
- `divider`: Use for lines and the border of inputs, selects and outline buttons.
- `control-border`: Use for checkbox and radio borders and the switch track. It keeps 3:1.
- `destructive`: Use for destructive text and invalid borders.
- `on-destructive`: Use for text on a filled `destructive` surface.
- `destructive-soft`: Use for the error box of a field and an invalid chip.
- `subtle-fill`: Use for quiet fills: the secondary button, label pills and chips (`QUIET_CHIP`). It is the ink at 6% over `surface`.
- `backdrop`: Use behind every overlay that dims the page (`BACKDROP`). It is the drop colour at 40%.

### Data colours

Eighteen user colours and eight label pairs come from the engine. Show them as dots of `x-zsd.icons.dot` size. Each dot keeps 3:1.

## Typography

- `title-lg`, `title-md`, `title-sm`: Use for an app's page, section and card titles.
- `headline-md`: Use for dialog, sheet and empty-state titles.
- `body-lg`: Unused: fields use `body-md` at every width (owner, 2026-11-28).
- `body-md`: Use for body text, menu items and field text.
- `body-sm`: Use for dates and counts beside a title.
- `label-md`: Use for button and segment labels.
- `label-sm`: Use for badges, key hints, tooltips and section labels.
- `code-sm`: Use for inline code in notes (`font-mono`).

Use weights 400, 500 and 600 (700 only with bold tabs). Use tabular numbers for counts.

## Layout

Use the `xs` to `section` spacing steps. Controls use `control-md`; dense rows `control-sm`, `control-xs`. `pad-md`, `pad-sm`, `pad-xs`, `hairline` stay inside controls; rows use `row-height`, `row-pad`. `x-zsd.density` holds compact and large.

### Responsive behavior

Below `x-zsd.breakpoints.md` the sidebar becomes a drawer. With a coarse pointer rows grow to `touch-target`; a control keeps its height in a `touch-target` hit area. Key hints hide on a phone.

## Elevation & Depth

Five depth levels: `surface-ground`, `surface`, `surface-raised`, `surface-overlay`, `surface-popover`. In light mode `surface-ground` to `surface-raised` step lighter, and upper layers separate with layered shadows. In dark mode all five step lighter up to `L 0.285` with top-edge `on-surface` highlights. Raised surfaces use `x-zsd.elevation` without borders; inputs and outline buttons use borders without shadows.

- `xs`: segment thumb, cards, tiles.
- `sm`: tooltips, graph nodes.
- `md`: menus, select lists.
- `lg`: dialogs, sheets, popovers, toasts.
- `float`: dragged items.

## Shapes

- `l1`: Use for parts inside a control: checkbox, chip, select item, bold segment item.
- `l2`: Use for controls and inner items: buttons, fields, selects, badges, menu items, tooltips, nested cards.
- `l3`: Use for unpadded container surfaces: flush segment track, attached sheet corners.
- `full`: Use for avatars, dots, radios and switches only.

Padded containers compute concentric corners (`R_outer = R_inner + padding`, capped at twice `l3`) in `src/styles/theme.css`. Nested cards inherit `l2`.

The checkbox keeps `l1`. `--radius-check` defaults to `full`, so an app can round its own boxes.

## Components

### Button

Use `button-primary` for the one solid action of a screen and `button-primary-hover` under the pointer. Use `button-outline` or `button-secondary` for other actions, `button-ghost` for the weakest, `button-destructive` to delete. Disabled buttons drop to half opacity and take no pointer.

With `loading` a button keeps its size and focus and ignores clicks; `loadingText` replaces the label, or the button dims to 70%. No spinner.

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

Use `selection-row` with stronger text and a short accent bar for the chosen row, one tint for each view. A row under the pointer takes a share of that tint, in every list.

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

### Tooltip

Use `tooltip` to repeat the name of an icon-only button. It never holds new information.

### Toast

Use `toast` for the result of an action. Undo and quick choices sit in the toast; Esc does not close it.

### Status

Pair `success`, `warning`, `info` or `destructive` with a word; a badge tone adds a `x-zsd.icons.dot-sm` dot. Progress ends `success` or `destructive`. `highlight` marks hits.

### Calendar

Use `calendar-day-selected` for the chosen day. Today is a short `accent-text` dash under the number.

## Do's and Don'ts

- Do keep one primary action (R3).
- Do give navigation an icon (R6).
- Do keep shared controls still (R14).
- Do write plain key hints (R5).
- Do not add colours by hand.

## Motion

`MotionProvider` enables motion; `animated` overrides. Every movement is named in one registry (`src/internal/motion-registry.ts`) and takes its time from `--motion-t-<name>`: no part writes a time, a distance or a scale of its own. Times are 100, 150, 200, 320 and 400 ms; the two longest are for rare moments. Use Fluent 2 curves, the calm spring (`MOTION_SPRING`) for what changes place, and the lively spring only for a thing turned on, a completion and the end of a path. A movement swept from the keyboard many times a day (the palette, a tab's panel) is still until the person turns it on. The person chooses a preset (`premium`, `calm`, `quiet`), each movement and each behaviour (bounce, stagger, follow-through, wide refusal) with `MotionChoice`. Never a loop, a spinner or motion on load. Limit press travel on wide buttons. Reduced motion changes states at once. Event progress jumps unless live (`Count rolling`, `LevelMeter`, `ItemList`).

## Iconography

Use Sigrid Icons (R6) with the stroke and caps of `x-zsd.icons`. Use `x-zsd.icons.size-md` in controls and `x-zsd.icons.size-sm` in dense rows. An icon-only button has a name and a tooltip; a row with no icon keeps an empty slot.

## Imagery

Thumbnails show an attachment's image, cropped square, alt text empty: the row names it.

## Accessibility

Every control shows the `x-zsd.accessibility` ring. Inside the inverted toast the ring takes the toast text colour. Text keeps 4.5:1 and control borders and rings keep 3:1 on every surface and theme (`test/contrast.test.ts`, `test/theme-engine.test.ts`). Hidden inputs show focus through their label.

### Review checks

Open items stay in `x-zsd.unresolved`. Each approved deviation from Ark or Park UI names its decision in `docs/component-inventory.md`.
