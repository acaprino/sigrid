---
name: sigrid-theme
description: Configure a theme, brand colour, palette, typography, density, icon pack, motion, shader background, sounds or language in a React app using @acaprino/sigrid.
---

# Configure a Sigrid app

Read the project's instructions and the installed `@acaprino/sigrid/AGENTS.md`, then `docs/reference.md`
under the same package root. Use the existing theme setup. The starter defines it in `src/look.ts` and
applies it in `src/main.tsx`.

When comparing Sigrid Canvas frames, use `sigrid-canvas` and follow `docs/design-canvas.md` in the installed package when available.
A frame may carry its own theme and scheme to compare looks. Check the chosen look on the same screen at both widths and apply it in the app’s theme, never per screen.

## Look up the installed API

```bash
npm exec --no -- sigrid-catalog extendTheme ThemePresetOverride applyKeptScheme ThemeShell
npm exec --no -- sigrid-catalog --packs
npm exec --no -- sigrid-colors '#00857a' --harmony analogous --tone calm
```

## Apply the theme

When adding appearance controls, follow the installed `docs/screen-rules.md` and compare
`npm exec --no -- sigrid-catalog Swatches ColorPicker ColorMatch`. Use the primitive for a fixed choice,
the component for editing a colour or the assembly for the matching task. Take each import from that
catalogue. Keep the layout and the selected controls stable across theme changes.

1. Preserve the current preset unless asked to change it. Use `extendTheme` to customize `dreamdiver`,
   `neotokyo`, `margin`, `kinetic`, `ashfall`, `meridian`, `brera`, `andante`, `velina`, `lume` or `office-pro`. Use `defineTheme` for a complete generic preset.
   For a standalone palette, use `colorPalette`. Keep appearance in Sigrid's settings without app CSS.
2. Start from one six-digit brand seed. Keep the starter's reasoned `color-value` annotation.
   Use `palette` for a preset palette. Explicit `color` overrides its seed. In a Tauri app that offers
   “Follow system accent”, read the host OS `#rrggbb` with `useSystemAccent` from `@acaprino/sigrid/tauri`
   (falling back to the brand seed in browsers) and sync desktop frame / mobile system bars with
   `useWindowTheme` or `<TauriNative windowTheme />`. A standalone palette defaults to
   monochromatic harmony. Preserve a theme's defaults unless the task calls for a change. Reserve `spot`
   for attention now and user-assigned colours for small `Dot` marks.
3. Set density and fonts on the theme. A shape override belongs under `look`. To replace a preset's custom
   radii with the round scale use `look: { shape: 'round', radii: undefined }`. Follow “Native-First GUI Craft” in
   `DESIGN.md` and “Typographic roles and type scales” in `docs/reference.md`: keep **hinted body, character headings**
   on desktop themes — use OS-hinted `system` (`SYSTEM_FONT`: Segoe UI Variable / SF Pro / native OS sans, `0em` tracking
   `<= 16px`) or TrueType-hinted `plex` (`IBM Plex Sans`) for 12–14px UI body text (`ashfall`, `dreamdiver`, `meridian`,
   `andante`, `lume`, `margin`, `neotokyo`, `brera`, `velina`), and reserve unhinted expressive faces (`serif`,
   `instrument`, `geist`, `chakra`) for headings (`>= 18px`) and display figures (or large 44px HiDPI mobile themes like
   `kinetic`). Verify any unhinted body face at 100% Windows 96 DPI before shipping. Keep the roles for body, headings,
   numeric values and code separate.
   Office Pro pairs Inter with the `desktop` scale and `OMAKASE_ICONS` from `/icons-omakase`.
   Compare the same labels at 100% and 200% in both schemes. For low-DPI colour fringes in Office Pro,
   Ashfall or Andante, compare `look.textSmoothing` with `'auto'` as described in “Desktop text rendering”
   in `docs/reference.md`. Keep rendering choices in the theme.
   Base sizes and weights are defaults. Preserve the active scale, heading levels and numeric alignment
   when changing faces. Follow “Reading and copying text” in `docs/reference.md`.
   Check that page, section, card and small titles descend visually, including on the expressive
   scale. Verify actual font loading, weights and italics. Compare equal-length amounts with
   different digits. Test a three-line heading at 200% and fields with a coarse pointer.
   Preserve `fonts.css` and `theme.css` when compiling Tailwind.
4. Apply the same options through `applyKeptScheme` before paint and `useSchemeCommands` inside
   `CommandsProvider`. Let the palette select Light, Dark or System. A theme carries no frame: `ThemeShell`
   takes the app's own `frame`, and changing the theme never changes the structure.
   Choose `frame="workbench"` independently for a collection beside open documents. See “Workbench”
   in `docs/patterns.md`.
5. Check the provider import when changing presets. `THEME.iconPack` is an ID. Pass the corresponding pack
   **object** to `IconProvider` once, along with any pack rendering parameters (`strokeWidth`, on the 24px grid: leave it out to keep
   the stroke the set was drawn with, which `sigrid-catalog --packs` lists as “stroke as drawn”, `cap`,
   `join`, `secondaryOpacity`, `secondaryTone`; or `iconSettings` on `extendTheme` / `applyIconSettings`). The starter
   pairs Ashfall with `LUCIDE_ICONS`; for icons drawn for 16 and 20px rather than resized, consider
   `OMAKASE_ICONS` or `FLUENT_ICONS` (each glyph takes the drawing of its size by itself, where the installed version has them). Use `Icon` for every semantic name, with no cross-pack
   fallback or user-facing pack picker. Use `sigrid-catalog --packs` and `docs/icons/README.md` for native style, corner
   entries such as `filled`, `round-filled` or `omakase-sharp-two-tone`, and the sizes each family drew its icons for.
6. Coordinate the sensory profile with saved preferences. Keep motion and sound opt-in with
   `useKeptMotion`, `MotionProvider`, `MotionChoice` and `useKeptSound`. Use the same
   `pack={THEME.soundPack ?? undefined}` for `InteractionSound` and `SoundSettings`.
   Use `WordsProvider` with `WORDS_BY_LANGUAGE` and `LOCALE_BY_LANGUAGE`, and keep the document language in sync.

Follow the **Motion Primitives + Sigrid shell** protocol in the installed `docs/motion.md`. A theme
supplies motion defaults. The user's opt-in is separate. Apply `applyKeptMotion` before paint with the
same options as `useKeptMotion`. Pass `enabled` as `animated`, plus `ease`, `pace` and `settings`, to
`MotionProvider`. Let built-in controls and `@acaprino/sigrid/motion` inherit the choice.

Rich (`premium`) defaults to bounce and stagger. Calm (`calm`) shortens transitions and disables both
by default. Minimal (`quiet`) keeps only essential feedback. Preserve per-movement switches, speed and
effects when changing themes. System reduced motion takes priority. Avoid idle animation.

See “Direct manipulation” in the installed `docs/patterns.md`. Check the same gesture across themes.
For example, turning off `detent` stops the slider grip from growing. With `valueBubble` enabled
the value still follows the drag.
Keep `Button glass` over media and preserve opaque fills under reduced transparency and forced colours.
For a procedural backdrop, look up `MaterialSurface` in the installed catalogue and follow `docs/motion.md`.
Choose among supported textures. Use `ember-glow` for a warm lower edge, `fibra` around a central reading
or `node-pulse` for a decorative network. Keep the texture on the app surface, outside the theme.
The `shader` prop requests WebGL 2. Keep motion opt-in and verify the static fallback.

## Verify

Use “Row actions and summaries” in the installed `docs/reference.md`. Ashfall sets
`look.rowActions` to `contextual` and Meridian sets `look.summaryWhen` to `closed`.
Use `extendTheme` for app defaults. Explicit component props take priority. Preserve omitted
values when switching themes. In the showcase compare **Components → Row actions and summaries**. Switch themes over an
open editor and verify the draft, focus and open state. Check both directions, keyboard focus,
forced colours and touch. Keep fold thresholds and content local to the component.

Build the app. Follow the installed `docs/checks.md` or `sigrid-audit` for a combined report.
Review `themesChecked` for actual seed coverage. Verify rendered text, frame, glyphs, pane hairlines, bordered inputs, focus and selection
in both schemes at phone and 100% (96 DPI) desktop widths. Compare a linked card with a summary before hover.
Check that step symbols and partial progress remain legible with forced colours and motion off.
Change the theme with a place selected in the sidebar and verify the same place is still current.
Apply “Feedback and overlays” in `docs/screen-rules.md` across themes. The task determines the component.
Verify that a `Note` still explains the issue without colour and that the focus ring and Cancel remain
visible in `ConfirmDialog`. A theme change must never turn a notice into a modal.
See “Actions, progress and navigation” in the installed `docs/screen-rules.md`. Report unverified states.
