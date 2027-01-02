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
      - src/theme-presets.ts
      - src/color-palette.ts
      - src/frame.ts
      - src/styles/fonts.css
      - src/internal/motion-registry.ts
      - src/styles/theme/motion.css
      - src/internal/media.ts
      - src/layout/app-shell.tsx
      - src/primitives
      - src/components
      - src/layout
      - src/assemblies
      - src/internal
      - docs/tokens.css
      - docs/reference.md
      - docs/motion.md
      - agents/catalog.json
      - showcase
  review:
    status: draft
  intent:
    audience: People who use the owner's apps (to-do, mail and more), many with ADHD.
    primary-task: Find, read and act on items with one clear action at a time.
    character: Native-first, ADHD-first GUI toolkit (web-based apps that render and behave like native desktop and mobile software at 96 DPI and HiDPI alike). Neutral surfaces with crisp pane definition, one accent, Ark UI controls styled on Sigrid's tokens, optional motion that explains a change.
    density: "compact, normal (default), large"
    theme: light and dark over BASE_THEME; apps derive palettes from one colour
    references:
      - "Ark UI 5.39.3: behaviour, anatomy, keyboard."
      - "Motion 14.6.0 and Motion Primitives inside Sigrid's motion settings (owner's rule of 2026-12-15)."
      - "Owner rules R1-R14 through 2026-12-07 (BASE_THEME, 600 headings, glass default, hairline borders, 90-340ms motion), R15 on 2026-12-17 (the screen before its data), ActionDisplay on 2026-12-21 (semantic action icons default with Tooltip, user-configurable icons/both/labels, R3 verb protection), Native-First GUI Craft on 2026-12-31 (OS-hinted SYSTEM_FONT baseline, 0em tracking <=16px, icon sets shown as their authors drew them, with their own strokes and the drawing made for each size, full-contrast button icons, defined 96 DPI panes and quiet chrome states)."
  preferences:
    must-use:
      - "R1: chosen row uses calm selection tint and medium text. Mark the current destination with place-mark. Use one tint per view."
      - "R2: one accent guides attention; spot marks today/unread."
      - "R3: at most one solid primary action per region, including a BottomTabs action unless its emphasis is quiet. None in menus. Name destructive actions and use the destructive variant."
      - "R4: monotonic elevation, no nested raised cards. The theme supplies the edge, including any combined finish."
      - "R5: counts on actionable nav rows only; 12px key hints (caps if boxed), hidden on phones."
      - "R6: nav rows and menus carry a Sigrid icon or empty slot, at full contrast (opacity-100) and with the stroke its set was drawn with (no stroke of the toolkit's own, no non-scaling-stroke); iconless group headings omit the slot, and column headers/brands and list search magnifiers share the 0px inline-start edge of the row content below. Action buttons with a semantic `icon` follow `ActionDisplay` (`icons` with Tooltip by default, `both`, or `labels`; destructive/hold keep their verb under inherited `icons` per R3; per-button `actionDisplay` overrides)."
      - "R7: use typographic roles, theme corners and density. Native-first OS-hinted system type is the baseline; body/UI text <=16px keeps 0em tracking so 96 DPI ClearType stays crisp. Base UI uses 12–24px, 400/500/600 and 4/6/10px corners. Use three spacing levels from 4/8/12/16/24/32px."
      - "R8: 2px accent focus ring, 2px offset (inside where an edge would clip it), >=3:1 on every control."
      - "R9: accent text >=4.5:1 on page surfaces. Use the engine’s accent-text role."
      - "R10: user data colours appear as 8px dots."
      - "R11: Base defaults to Balanced. A theme can set its starting tone. Calm/Balanced/Vivid shift accents, marks, charts via data-tone, never surfaces."
      - "R12: offer Undo after routine reversible changes. Confirm sensitive or irreversible actions once. Toasts stack up to ten. Z outside text fields undoes in reverse order."
      - "R13: up to five primary choices per group in settings and inspectors. Put secondary options in a closed Disclosure."
      - "R14: shared controls keep their place across views, especially on phones."
      - "R15: the screen before its data: a change of place draws the next screen's structure in the same frame (`Places`, no lazy screens), a place seen before comes back as it was left, and only values wait, in still skeletons of their size."
    must-avoid:
      - Side rails and accent bars on cards or fields.
      - App-added borders or shadows over a theme finish.
      - Sunken `surface-ground` fills or nested `Card` in raised cards.
      - Hand-rolled surface classes where Sigrid ships a component.
      - Key hints as boxes unless `keys` is boxed.
      - Decorative sparkles, bolts or info icons.
      - Decorative gradients (only `--data-gradient`, Rich neutral `Card spotlight`, the one pass of light of `Attention`, the reading ground under the words of a `MediaHero`, the recessed switch and `BottomTabs` action of the `tactile` chrome without `hairline`, and `MaterialSurface` textures).
      - Blur on UI surfaces outside toolkit component finishes (`tint.material`), window material or media `Button glass`.
      - Emoji in the interface (R6).
      - Idle loops on task controls and animated skeletons. Busy indicators may run only while work is pending.
      - Colour values outside the theme engine.
      - Data colours as filled blocks.
      - "Unhinted web fonts as default desktop UI chrome, negative letter-spacing on body/UI text <=16px, `vector-effect: non-scaling-stroke` on 14–16px icons, alpha-dimmed button icons (`opacity-80`), or invisible <=1.25:1 structural hairlines and borderless search fields that wash out on 96 DPI screens."
      - Page duplicating sidebar; underlined `link` buttons outside prose.
    preserve:
      - "Controls: 36px normal (32 compact, 40 large), 14px text; defined sidebar/pane separation, glass default."
      - "Fields/selects use control-border (1.65:1 hairline; 3:1 strong); checks, radios, switches, sliders use control-edge (3:1)."
      - "Motion follows the registry, preset, pace and individual settings. Reduced motion takes priority."
      - "Colours: engine only (colorPalette neutral), opaque pressed tokens."
      - "Coarse pointer: >=44px rows/targets, >=36px controls, body-lg text/fields, phone sheets."
      - "R10 exception: colour picker uses 24px swatches; part `color` overrides accent; a diagram that opts in (`GraphCanvas colored`) draws the colour of a kind as a line and a tint, with its key."
      - "Fonts: OS-hinted System font (`SYSTEM_FONT`: Segoe UI Variable / SF Pro / OS sans) default for Base, Ashfall, Dreamdiver, Andante and Lume; 17 bundled OFL families (IBM Plex Sans/Mono TrueType-hinted); numeric role; 0em tracking <=16px."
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
      - src/theme-presets.ts
      - src/color-palette.ts
      - src/frame.ts
      - src/styles/theme.css
    font-assets:
      - src/styles/fonts.css
    image-assets: []
    icon-assets:
      - src/internal/DreamdiverIcons/index.tsx
      - src/internal/CarbonIcons/index.tsx
      - src/internal/CooliconsIcons/index.tsx
      - src/internal/KeylineIcons/index.tsx
      - src/internal/TDesignIcons/index.tsx
      - src/internal/SiemensIxIcons/index.tsx
      - src/internal/IconautIcons/index.tsx
      - src/internal/FluentIcons/index.tsx
      - src/internal/MingCuteIcons/index.tsx
      - src/internal/OmakaseIcons/index.tsx
      - src/internal/LucideIcons/index.tsx
      - src/internal/TablerIcons/index.tsx
      - src/internal/PhosphorIcons/index.tsx
      - src/internal/HugeiconsIcons/index.tsx
      - src/internal/RemixIcons/index.tsx
    checks: design-check.config.json
  unresolved:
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
    spring-bouncy: "stiffness 580, damping 30, mass 0.8 (283ms)"
    tooltip-delay: 450ms
  icons:
    size-md: 16px
    size-sm: 14px
    dot: 8px
    dot-sm: 6px
    stroke: "the icon set's own (Dreamdiver 1.35)"
    cap: round
  layers:
    frame-overlay: 40
    overlay: 50
    overlay-step: 3
    toasts: 1000
  density:
    compact: "controls 32/28/24px, pads 12/10/8px, row 32px, row-pad 8px; a row has 4px over its lines and 8px between parts"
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
        on-success: "#101010"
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
  on-success: "#FFFFFF"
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
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.1
  reading-title-sm:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 1.2
  title-lg:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.17
  title-md:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
  title-sm:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.33
  headline-md:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
  body-lg:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  body-md-plex:
    fontFamily: "IBM Plex Sans, Inter, Lexend, Nunito, Figtree, Archivo, Source Sans 3, Geist, Exo 2, Chakra Petch, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  body-sm:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.38
  reading:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, Instrument Sans, Atkinson Hyperlegible Next, Source Serif 4"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.75
  label-md:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
  label-sm:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.5
  figure-lg:
    fontFamily: "Plus Jakarta Sans, Source Serif 4, Instrument Sans, sans-serif"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.1
  code-sm:
    fontFamily: "Cascadia Mono, Cascadia Code, JetBrains Mono, IBM Plex Mono, Geist Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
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
  2xl: 32px
  3xl: 48px
  4xl: 64px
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

### How to apply the rules

Use the installed version. R1–R15 in `x-zsd.preferences.must-use` define the shared behaviour.
Base values describe the starting look. A theme or density may change those values through the
[documented dials](docs/reference.md#what-the-base-sets-and-what-a-theme-may-set). The app chooses
the frame. The person's accessibility settings and saved choices apply across themes.

| Decision | Where to look |
|---|---|
| Choose a control, feedback or the right moment to ask | [Screen rules](docs/screen-rules.md) and [AI and agent turns](docs/ai-documents.md#feedback-in-generated-interfaces) |
| Choose type, spacing, colour or an edge | [Typographic roles](docs/reference.md#typographic-roles-and-type-scales) and [layout](#layout) |
| Choose when a part moves | [Motion guide](docs/motion.md) and the installed movement registry |
| Adapt one task across widths and input types | [Patterns](docs/patterns.md) and [phone layouts](docs/mobile.md) |
| Review the result | [Design laws](docs/design-laws.md) for judgement and [checks](docs/checks.md) for measured coverage |

Skills, starter instructions and examples apply these rules. Treat historical inventories, original
ADR figures and external references as background. If a worked example differs, follow the current
rule and look up the installed API before using it. Report any implementation gap.

Shared design system for the owner's apps: native-first web-based GUIs with Ark UI behaviour, Motion animations under the registry shell, `BASE_THEME` baseline, rules R1–R15 (`x-zsd.preferences`). Follow [interaction defaults](docs/patterns.md#familiar-interaction-defaults).

### Native-First GUI Craft (owner's rule of 2026-12-31)

Sigrid is designed first for **native-like web-based GUIs** (desktop Tauri windows, productivity workspaces and mobile apps) — never as a Retina-only marketing stylesheet. Every default must read cleanly on **96 DPI / 100% Windows (`1dppx` ClearType)** as well as macOS Retina and phones:

1. **OS-hinted typography by default, hinted body + character headings, zero negative tracking <= 16px.** `BASE_THEME`, `ashfall`, `dreamdiver`, `meridian`, `andante` and `lume` use `SYSTEM_FONT` (`Segoe UI Variable Text` on Windows, `SF Pro` on macOS/iOS, native sans on Linux/Android — full TrueType hinting, native optical sizing `opsz`, zero WOFF2 download) for UI/body text. `margin`, `neotokyo`, `brera` and `velina` use TrueType-hinted `IBM Plex Sans` for 12–14px UI text while keeping their signature character faces on headings and figures (`Chakra Petch`, `Source Serif 4`, `Instrument Sans`, `Geist` on `meridian`). `kinetic` retains `Nunito` for large 44px HiDPI mobile screens. [Office Pro](docs/reference.md#office-pro) pairs bundled Inter with the `desktop` scale, verified at 96 DPI. Check [desktop text rendering](docs/reference.md#desktop-text-rendering) when changing faces or smoothing. Body and UI text `<= 16px` stays at `0em` tracking so subpixel rasterizers never crowd glyphs; tight tracking starts at titles `>= 18px`.
2. **Icons as their set drew them, for their size, at full contrast.** <a id="icons-drawn-for-their-size"></a>A set stays what it is (the owner's rule of 2026-12-31): Sigrid shows every icon set as its author drew it and sets no stroke of its own. A stroke glyph is drawn with the stroke of its set, in units of the 24px grid: `2` for Lucide, Tabler, coolicons, Keyline and TDesign, `1.75` for Iconaut, `1.5` for Hugeicons, `1.35` for Dreamdiver. It scales with the icon, with no `vector-effect: non-scaling-stroke`. A set that draws an icon more than once, each on the pixel grid of one size, is used that way: every glyph takes the drawing made for the size it is drawn at, with the stroke its author fitted to it. `OMAKASE_ICONS` has a drawing for 16, 20 and 24px (strokes `2.25`, `1.8` and `1.5`: a pixel and a half at each size), `FLUENT_ICONS` a grid for 12, 16, 20, 24, 28, 32 and 48px, and `CARBON_ICONS` a 16, 20 or 24px glyph where IBM drew one. Between two drawings a glyph takes the smaller and resizes it. A set with one drawing is resized to every size, on its own stroke (Lucide's `2` is `~1.33px` at 16px, Hugeicons' `1.5` is `1px`). Only the app or the person changes a stroke, for every stroke icon at once (`strokeWidth` on `IconProvider`, `iconSettings` on a theme, `applyFont(…, { iconStroke })`): a measurement that favours another number informs that choice and never changes how a set is shown. Draw an icon at a size its set was drawn for (16 or 20px beside text): no set has a drawing for 14px. Icons inside buttons render at full `opacity-100`.
3. **Defined panes, borders and interactive states at rest.** Panes separate cleanly at `1dppx` (`Ashfall`: cool-gray `#eef1f5` sidebar against `#ffffff` canvas, `~1.43:1` `#d4d8df` hairlines in light; monotonic dark ladder `#0b0c0f → #131518 → #1a1d22 → #1f2228 → #252930` with `~1.49:1` `#31353e` hairlines in dark). Quiet chrome keeps 1px bordered search fields (`--color-input`), legible hover (`>= 5%` ink) and press (`>= 8%` ink) steps, and calm accent-tinted row selection (`--color-selected`, R1).
4. **Native input and window discipline.** Arrow cursor on controls, no ghost drag of chrome links/images, immediate opaque pressed states, zero blank place transitions (R15), and visual verification at both 100% desktop DPI and phone width.

### Taxonomy

Sigrid is component-first: `ground` holds tokens (primitives in token-first systems); `primitives` exports atomic UI controls ([reference](docs/reference.md)).

### Implementation

Query the installed catalogue for the parts you use. In the toolkit repository, `npm run showcase` opens the examples.

### Themes

Generic themes (`applyThemePreset`, `src/theme-presets.ts`) keep every principle:

| Rule | Base | `dreamdiver` | `neotokyo` | `margin` | `kinetic` | `ashfall` | `meridian` | `brera` | `andante` | `velina` | `lume` | `office-pro` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R2 | Accent + selection | `complementary` | `complementary`, Vivid tone | `monochromatic` | Graphite selection | `monochromatic` | `monochromatic` | `complementary` brass spot | `monochromatic` | `monochromatic` | `monochromatic` | `monochromatic` |
| R3 | ≤1 solid primary per region | Base | Base | Base | `BottomTabs` action (not `quiet`) / solid | Base | Base | Base | Base | Base | Base | Base |
| R4 | Shadows | Slate sheet | 1px + 45° chamfer | Flat panes, 4px gutter | Top hairline + drop | 1px hairline | Soft elevation | Flat ruled cards | Flat with near-white navigation and fine dividers | White panels on warm paper, hairlines | Hairline groups, lighter layers in dark mode | Neutral panes, hairlines and soft fields |
| R7 | 12–24, 36px, 4/6/10, System | 32px, System | 32px, 0/2/2, Plex Sans + Chakra Petch + JetBrains Mono | 26px, 0px, Plex Sans + Plex Mono | 44px, 8/11/18, Nunito + Figtree figures, Expressive | 36px, 6/8/10, System | 36px, 5/8/12, System + Geist titles + Geist Mono | 36px, 2/3/4, Plex Sans + Source Serif 4 titles and display figures | 36px, 4/6/10, system font and round checkboxes | 36px, 4/8/12, Plex Sans + Instrument Sans titles + IBM Plex Mono | 44px, 8/12/18, system font, Expressive | 32px, 4/6/8, Inter, Desktop |
| R13–14 · `rowActions` / `summaryWhen` | `visible` / `always` | Base | Base | Base | Base | `contextual` / `always` | `visible` / `closed` | Base | Base | Base | Base | `contextual` / `closed` |
| Motion | `fluent` 1 | `fluent` 0.9 | `ease-out` 0.75 | `ease-out` 0.7 | `ease-out` 1 | `ease-out` 1.05 | `fluent` 0.85 | `ease-in-out` 0.95 | `ease-out` 0.9 | `ease-out` 1 | `ease-out` 0.9 | `ease-out` 0.9 |
| Display figures | still | fast | fast | still | normal | faster | faster | normal | fast | still | still | still |

## Colors

- `primary`, `primary-hover`, `primary-active`, `on-primary`: Solid action (|Lc| 65, 4.5:1). The palette chooses the action, accent, ring and selection hues. Red is a valid brand colour.
- `accent-mark`, `accent-mark-hover`, `accent-mark-active`, `on-accent-mark`: Checked controls, progress, charts (3:1).
- `accent-text`, `accent-soft`: Add actions, links, focus ring (4.5:1), tint.
- `spot`, `on-spot`, `spot-mark`, `spot-soft`, `spot-text`: Today, unread, due (4.5:1 / 3:1).
- `place-mark`, `sidebar-place-mark`, `sidebar-place-count`: the slim bar of the current place, the line under the current tab and the count of the current place. They take the harmony's spot (the brand's own mark in `monochromatic`), 3:1 on the grounds and on the chosen row. Actions and the selection stay on the brand hue.
- `selected`, `on-selected`: Active row tint and ink.
- `surface`, `on-surface`, `surface-ground`, `surface-raised`, `surface-overlay`, `surface-popover`: Monotonic surfaces.
- `text-soft`, `text-muted`: Secondary text, metadata, keys (4.5:1).
- `divider`, `control-border`: Hairlines, field borders (1.65:1; 3:1 `strong`). `control-edge` holds 3:1 always.
- `destructive`, `destructive-hover`, `destructive-active`, `on-destructive`, `destructive-soft`: Delete and errors.
- `success`, `on-success`, `success-soft`, `warning`, `warning-soft`, `info`, `info-soft`, `highlight`: Status pairs, confirm fills, match.
- `subtle-fill`, `backdrop`: Neutral fills, modal dim (`BACKDROP`, 40%).

### Data colours

18 user dots (`x-zsd.icons.dot`, 3:1), 8 label pairs, 4 harmony slots (`--color-harmony-1..4`).

## Typography

- `reading-title-lg`, `reading-title-sm`: Article headlines (`ArticleHeader`, `Prose`), hero figures (`Metric`, `ProgressRing`).
- `title-lg`, `title-md`, `title-sm`, `headline-md`: Page, section, card, dialog titles.
- `body-lg`: Coarse-pointer body and fields (`pointer-coarse:text-base`).
- `body-md`, `body-md-plex`: Fine-pointer body in the OS-hinted system UI font (`SYSTEM_FONT` default, 0em tracking) or bundled OFL faces (`IBM Plex Sans` TrueType-hinted).
- `body-sm`, `reading`: Metadata (`body-sm`), long prose (`Column width="prose"`).
- `label-md`, `label-sm`, `code-sm`: Labels, badges, key hints, inline code (`font-mono`).

Choose `Heading` by visual role and set its semantic level from the document outline. Keep one page heading. Use `Text` for prose, `Text numeric` for aligned values and the code role for source. See [the full role table](docs/reference.md#typographic-roles-and-type-scales).

17 OFL families (`applyFont`, `applyHeadingFont`, `applyNumericFont`, `applyThemePreset`). Weights 400–600 (700 bold tabs/`kinetic`); tabular counts.

Each title, overline, button and figure is a typographic role (`type-display`, `type-title`, `type-heading`, `type-subheading`, `type-headline`, `type-card`, `type-figure`, `type-label`, `type-button`) whose size, line height, tracking, weight and case the theme's `typeScale` writes as variables. `swiss` (Meridian and Velina) sets titles at 400 from 18px up and smaller titles at 500. Short titles use tighter lines and letter spacing as they grow. Keep visual ranks descending and follow [Reading and copying text](docs/reference.md#reading-and-copying-text) for long titles, truncation and selection. The title of a `Panel` (`type-panel`) and the heading of a column (`type-table-head`) are roles too.

## Layout

Space is one scale: `xs`–`2xl` (4, 8, 12, 16, 24, 32px), `3xl`/`4xl` (48, 64px) for a page read once, `hairline` (2px) only between the rows of one group. A screen keeps three levels: inside a group (4 or 8px), between siblings (12 or 16px), between sections (24 or 32px); the levels between groups are multiples of 8 and the room between two groups is at least twice the room inside one. Align group headings, column headers/brands and list search magnifiers at 0px on the row content's inline-start edge. Ignore hover or selection highlight boxes; over visible bordered card grids, align headings to the card edge. Controls `control-md/sm/xs`, `pad-md/sm/xs`; rows `row-height`, `row-pad`: measures of a control, set by the density (`x-zsd.density` defines compact/large), not spaces between elements.

Room inside a surface is the theme's `room`, which writes variables only (`--card-pad`, `--card-gap`, `--page-pad`, `--page-gap`, `--sidebar-pad`, `--sidebar-gap`, `--nav-icon-gap`, `--panel-pad`), each a step of the scale. The base values and what each dial may set are in [the technical reference](docs/reference.md#what-the-base-sets-and-what-a-theme-may-set).

### Responsive behavior

`AppShell` switches drawer (`shell-drawer`), rail (`shell-sidebar`), full, inspector (`shell-inspector`). These are container widths. `usePhone()` requires both a viewport below `md` and a coarse pointer. Coarse targets and text apply at any width. Short windows use compact bars.

## Elevation & Depth

Five monotonic levels: `surface-ground`, `surface`, `surface-raised`, `surface-overlay`, `surface-popover`. No nested `Card` or sunken fills (`surface-nesting`). Raised surfaces keep `1px solid CanvasText` in `forced-colors`.

Elevation groups content. A person using touch must also be able to identify which card or row opens
before pressing it. Keep a visible action cue at rest, including in flat themes. Leave it off read-only content.

- `xs`: Segment thumb, cards, field groups, tiles, metrics.
- `sm`: Tooltips, graph nodes.
- `md`: Menus, select lists, chart tooltips.
- `lg`: Dialogs, sheets, popovers, toasts.
- `float`: Dragged items.

## Shapes

- `l1`: Checkbox, chip, select item, bold segment.
- `l2`: Buttons, fields, selects, badges, menu items, tooltips.
- `l3`: Unpadded containers, segment track (`hairline` inset), sheets.
- `full`: Avatars, dots, radios, switches (and `kinetic` pills).

Themes pick `square`, `sharp`, `soft`, `round` or `ThemeDef.radii`; concentric corners use `--radius-nest`.

## Components

### Card
`surface-raised` (`xs` or hairline by direction; `variant="section"` flat); `PreviewCard` for tiles.

### Button
`button-primary` (`-hover`, `-active`) for one solid action; `outline`/`secondary`/`ghost` for others; `destructive` deletes. `loading` holds size; opt-in `morph`, `hold`, `pop`, `glass`, `disabledReason`. Semantic `icon` adapts via `ActionDisplay` (`icons` with `Tooltip` default, `both`, `labels`; destructive/`hold` keep verbs under inherited `icons`; per-button `actionDisplay` overrides).

### Input
`input` + label + `input-error` below; `FieldGroup` on phone.

### Select
`invalid` uses `destructive` border; `disabled` dims half; phone sheets.

### Checkbox
`checkbox-checked` (`accent-mark`, `-hover`, `-active`) for checks, radios, switches.

### Segment
`segment-thumb` has a `hairline` inset and slides when selection motion is enabled. Bold `tabs` use 700.

### Label
`label-pill` with an `x-zsd.icons.dot` dot.

### Accent
`accent-link` for accent text; `accent-label` and `accent-spot` for today or unread.

### Selection
`selection-row` with medium text. Current destinations use `place-mark` or `sidebar-place-mark`.

### Description
`description` under a title.

### Control
`control-boundary` on fields; `separator` on outline buttons (`strong` uses border).

### Separator
`separator` between groups.

### Key
`key-hint` after labels; inherits fill colour inside solid buttons.

### Menu
`menu` and `menu-item-highlighted`; no solid buttons; destructive last after separator.

### Overlay and backdrop
`overlay-card` (`L3`), `menu` (`L4`), `backdrop` below desktop title bars.

Use the [least interruption the task needs](docs/screen-rules.md#feedback-and-overlays).
If a change is clear in place, keep focus there. Offer details on request, keep unresolved problems
visible and pause for a decision only when proceeding depends on it. This is a design judgement
across themes, reviewed by following the task.

### Tooltip
`tooltip` for icon-only names or brief feedback.

### Toast
`toast` for results and Undo (`stack-up`, `stack-down`, `stack-flat`).

### Status
Pair `status-success`, `status-warning`, `status-info` or `destructive` with words; `status-match` marks hits.
Give intermediate states a recognizable shape or value. Work in progress is `status-info` with the clock, never the
quiet fill of a remark: done, in progress and failed each keep their own mark, fill and word. Check the compact form with motion off and forced colours.

### Sound and speech
Play waves in `accent`; mark speech as selection, speakers as dots; settled `on-surface`, live `text-muted`.

### Calendar
`calendar-day-selected` for chosen day and `spot` dash for today.

## Do's and Don'ts

- Choose [summaries, secondary details and contextual actions](docs/patterns.md#summaries-and-secondary-actions)
  per component. A [theme](docs/reference.md#row-actions-and-summaries) may set row action and summary visibility.
  Explicit component choices win. Preserve open state, values and focus across themes and widths. Keep the
  essential task and recovery visible. Touch users must see every action. Keep inline details within R13.
- Do keep at most one solid primary action per region (R3) and monotonic elevation (R4).
- Do use Sigrid components (`own-class`) for the base interface and keep references clear. A drawing that [belongs to one product](AGENTS.md#what-belongs-to-one-product) stays in its app.
- Do add nav icons (R6) and keep shared controls still (R14).
- Do draw the screen before its data (R15): hold the places in `Places`, import every screen, and let only the values wait in `Loading` skeletons.
- Do write plain key hints (R5).
- Do take every space between elements from the scale (`Column`, `Cluster`, `Grid` `gap`), and give larger titles more room above than below (R7).
- Do align group headings, sidebar/drawer headers and list search magnifiers at 0px on the row content's start edge.
- Do not add manual colours or decorative gradients.

## Motion

Use motion to connect an action to its result, show where a view came from or make a data change easy to follow.
Keep shared controls in place (R14). The selected item, current value and outcome must remain clear with motion off.

Motion is opt-in through `MotionProvider` or a supported `animated` prop. `MotionChoice` offers Rich (`premium`),
Calm (`calm`) and Minimal (`quiet`). The 90–340 ms tokens above are base timings. Springs, theme pace and individual
settings shape playback. The system's reduced-motion preference takes priority.
The spring numbers above describe `MOTION_SPRINGS`. Shared layout markers use the separate non-overshooting `MOTION_PHYSICS.calm` profile. Keep the first view and skeletons still.
Use [Motion Primitives through Sigrid](docs/motion.md) for new effects.

## Iconography

`DREAMDIVER_ICONS` (R6) or root `IconProvider` pack (no fallback). Size via `x-zsd.icons` (full `opacity-100` in buttons). Every set keeps the stroke its author drew it with, and `OMAKASE_ICONS`, `FLUENT_ICONS` and `CARBON_ICONS` draw each size from the drawing made for it ([Native-First GUI Craft](#icons-drawn-for-their-size)). Action buttons declaring a semantic `icon` follow `ActionDisplay` (`icons` default with `Tooltip`, `both`, or `labels`).

## Imagery

Square thumbnails with empty alt when named by row; `Thumbnail` blurs while loading. A screen about one pictured thing opens with `MediaHero`: its words stand on a ground of their own, never on the bare picture, and with no picture the name takes its place on the primary colour, at the same height.

## Accessibility

Focus ring via `x-zsd.accessibility` (3:1). Text >=4.5:1; marks >=3:1; `control-border` 1.65:1 (3:1 `strong`); `control-edge` 3:1.

### Review checks

Open items in `x-zsd.unresolved`; historical notes in `docs/component-inventory.md`.
