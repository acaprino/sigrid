# ADR-0003: Universal fill polarity, APCA 65 labels, and primary vs accent-mark split

- **Status:** Approved (the owner, 2026-12-02: «è illeggibile», «regola universale e valida sempre, chiara e documentata e applicata capillarmente e globalmente», «APCA 65 stile Apple/Radix»)
- **Date:** 2026-12-02
- **Scope:** `@acaprino/sigrid` (`src/theme-engine.ts`, `src/color-theme.ts`, `src/hues.ts`, `src/internal/own-color.ts`, `src/styles/theme.css`, `src/primitives/*`, `src/components/*`, `src/layout/*`, `src/assemblies/*`, `DESIGN.md`, `test/*`)

---

## Current implementation

This record preserves the original 2026-12-02 decision. Use the current
[contrast roles](../DESIGN.md#colors) and [theme engine](../../src/theme-engine.ts) for implementation.
Primary text on filled actions uses `PRIMARY_TEXT_WCAG` (4.5:1) with `LABEL_LC` (65).
Essential marks, focus and `control-edge` use 3:1. The resting field hairline uses 1.65:1
on paper and raised surfaces, rising to 3:1 with strong controls.

## 1. Context

Two compounding flaws broke colours across light and dark schemes:

1. **WCAG-only label judgement + mid-tone dead zone.** Judging labels on filled surfaces by WCAG 2.1 ratio (4.5:1) alone gave dark labels to saturated mid-tones (`|Lc| ~40`, illegible) while forcing saturated blues, greens and oranges darker in dark mode. A first fix tried both labels and chose the smaller `ΔL`, which still washed mid-tones (`Emerald #10B981`, Nitro `Spot #389df6`) upward into chalky pastels (`#64b3ff`, `#41d399`) with barely-passing `|Lc| 60` dark ink, right beside white-ink buttons.
2. **One overloaded token (`--color-primary`) + dark-mode patches fighting each other.** Asking `--color-primary` to be both a solid button fill (carrying text) and a borderless 3:1 graphic mark (checkbox, switch, progress, slider, dot, chart series 0) mathematically banned luminous brands (`Solar #FFC300`, `Citrus #E4FD97`, `Mint #99E1D9`, `Ice Sky #7DD3FC`) from keeping dark ink in light mode, crushing them into muddy brown/olive. In dark mode, `colorTheme`'s hardcoded `L: 0.62` clamp and the obsolete 2026-11-26 white-label override crushed them into the exact same mud even on `#1d1d1d` where `#FFC300` already exceeds 11:1 contrast. Meanwhile, `own-color` copied identical sRGB-clipped light hexes into dark mode and `Slider` used `bg-paper` for its thumb.

What held and is unchanged: text on page surfaces (`ink` >= 7:1, `ink-soft`, `ink-mute`, `accent`, `spot-ink`, `selected-ink`, `sidebar-ink`, `destructive`, `success`, `warning`, `info` >= 4.5:1); control borders (`input` >= 3:1); dividers (`line` < 3:1); focus ring (`ring` = `accent`); the twelve OKLCH steps.

## 2. Decision

One universal rule, applied everywhere (`theme-engine.ts`, `color-theme.ts`, `hues.ts`, `own-color.ts`, `theme.css`):

1. **Universal polarity rule (`fillLabel`, `DARK_POLARITY_LC = 60`).** A filled surface takes **dark ink** (`ok(0.13, 0.02, h)`) **if and only if** the colour as given already holds `apca(darkInk, fill) >= 60`. Every other colour takes **light ink**. Same rule in light and dark, for `primary`, `spot`, `hueScale`, `hueFill` and raw `color="#rrggbb"`. Mid-tones are never washed upward into chalky pastels; luminous brands are never crushed downward into mud.
2. **Perceptual label floor (`labelReads`, `LABEL_LC = 65`, `LABEL_WCAG = 3`).** Every label on a filled surface holds APCA `|Lc| >= 65` (Apple/Radix standard) and WCAG `>= 3:1` (1.4.11 / large UI floor) at rest and on hover. `solveFill` moves away from the chosen label only as far as needed and never pushes a fill towards its own label. In dark mode, very dark fills (e.g. navy `#1E3A8A`, forest `#166534`) lift just enough to clear `3:1` against dark surfaces while preserving `labelReads`.
3. **Two roles, two tokens everywhere (`--color-primary` vs `--color-accent-mark`).**
   - `--color-primary` (`primary-foreground`, `accent-hover`): filled surfaces **with text** (solid `Button`, `Badge`, selected `Calendar` day, `ChipStrip`, `PillBar`, `SheetPile` count, active `Step` number). When a luminous fill sits under `3:1` against light backgrounds, `--primary-edge` adds a quiet 1px inset hairline (`color-mix(in srgb, var(--color-ink) 14%, transparent)`) so its boundary reads crisply without darkening the brand colour.
   - `--color-accent-mark` (`accent-mark-foreground`, `accent-mark-hover`): borderless graphics **without text** (`Checkbox`, `Switch`, `RadioGroup`, `Slider`, `Progress`, `Dot`, `Sparkline`, `Chart` series 0, active row/tab/pane indicator bars, `Steps` connector lines). Always holds `>= 3:1` on every background (WCAG 1.4.11); in dark mode luminous accents already clear 3:1 without moving.
4. **Remove competing dark-mode patches.** `colorTheme` starts `surfaces.dark.fill` from `pick.color` (removing the `L: 0.62` clamp), and `tokensFor` removes the obsolete 2026-11-26 dark white-label override.
5. **Scheme-aware `own-color` and `Slider` thumb.** `hueFill(hue, tone, scheme)` uses calm non-clipped chroma in dark and lifts dark tints to clear 3:1; `ownColorAttrs` populates `--color-accent-mark*`, `--primary-edge`, and APCA-computed `--own-given-on` for raw hexes; `Slider` thumb uses a light surface (`--color-raised` in light, `--color-ink` in dark) matching `Switch`.

## 3. Consequences

- Luminous accents (`Solar #FFC300`, `Citrus #E4FD97`, `Mint #99E1D9`, `Ice Sky #7DD3FC`, `Peach #FDBA74`) stay true to their brand colour (`ΔL = 0`) with crisp dark ink (`|Lc| 74–98`) in both light and dark, while checkboxes, switches, progress bars, sliders and chart lines stay at `>= 3:1` via `--color-accent-mark`.
- Saturated mid-tones (`Emerald`, `Violet`, `Rose`, Nitro `Spot`) stay vivid with crisp white ink (`|Lc| 65–77`) in both light and dark, never inverting polarity or washing into pastels.
- Dark brands (`Midnight`, `Forest`) stay rich in light and lift cleanly to `3:1` in dark with white ink.
- Every label on a fill across all catalog themes, custom accents, spots, `own-color` props and 108 hue scales holds `|Lc| >= 65` and `>= 3:1`; all page text retains full WCAG AA 4.5:1 / AAA 7:1.
