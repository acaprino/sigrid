---
name: sigrid-theme
description: Set or change the look of an app that uses the @acaprino/sigrid design system (Sigrid UI) - its complete generic theme, OKLCH colour palette, brand colour, harmony and spot colour, light and dark mode, corners, density, typography and fonts, motion and animation, sounds, and the language of the toolkit's words. Use it before choosing a theme, a colour, a font, a radius, a spacing or an animation there, and whenever a theme, dark mode or a sound is asked for.
---

# The look of an app made with Sigrid

Nothing of the look is a class, a style or a stylesheet. It is set once in `src/look.ts` through one unified generic
**Theme** (`ThemePreset`) and put on the page before the first paint. The reference table is in
`node_modules/@acaprino/sigrid/AGENTS.md`, «The look of an app»: read it first, at the version installed.
`agents/starter/src/look.ts`, `main.tsx` and `App.tsx` in the same folder are the wiring to copy from.

Before calling a function, look it up: `npx --no sigrid-catalog extendTheme colorPalette applyKeptScheme ThemeShell`
prints how each is called and the entry it is imported from. Do not guess an argument.

- **Complete generic themes (`THEME_PRESETS`).** Sigrid ships five pure declarative generic themes built exclusively
  from base-engine dials (zero theme-specific CSS, zero component branches): `dreamdiver` (native desktop suite,
  sheet frame, compact density), `neotokyo` (industrial HUD, 45° chamfers, Exo 2 + Chakra Petch + JetBrains Mono),
  `margin` (high-density square workstation, Plex + JetBrains Mono), `kinetic` (calm roomy consumer mobile look,
  44px controls, Figtree, Phosphor icons), and `ashfall` (quiet white/charcoal hairline workspace, regular menu bar +
  inset search, Inter, Lucide icons). Each theme bundles look dials, corners, typography, density, icon pack, sound
  pack, motion feel, curated palette seeds, and a preferred `FrameDef` (`ThemeShell`). Customize one in a single call
  with `extendTheme('ashfall', { id, label, color: '#00857a' })` (or author a new generic theme with `defineTheme`),
  then pass it directly to `applyKeptScheme` and `useSchemeCommands` — one call applies colours, geometry, density,
  typography and motion together.
- **Palettes & OKLCH colours (`colorPalette`).** Any theme accepts a single brand `#rrggbb` seed colour (plus optional
  `harmony: 'monochromatic' | 'complementary' | 'analogous' | 'tetradic'`, `spot: '#rrggbb' | null`, `sidebar: 'tenue' | 'piena' | 'scura'`,
  `ground: 'neutral' | '#rrggbb'`, and `tone: 'calm' | 'balanced' | 'vivid'`). For a standalone neutral Base palette
  without a full theme preset, call `colorPalette({ id, label, color, harmony, spot, sidebar, ground })`. The OKLCH
  engine computes every surface, ink, selection, spot and harmony token in light and dark while holding WCAG 4.5:1
  text, 3:1 non-text indicators, and APCA |Lc| ≥ 65 on fills. Preview any hex before choosing it with
  `npx --no sigrid-colors '#rrggbb' [--harmony ...] [--tone ...]` or the showcase's **Color & Palettes** view. Never
  hand-pick shade arrays, write raw `--color-*` overrides, or scatter extra hexes. Keep the accent for primary
  actions/selection, `spot` for "attention now" (due, unread, running), and user colours as 8px `Dot` marks (R2, R10).
- **Light and dark (`Scheme`).** `applyKeptScheme` in `src/main.tsx` and `useSchemeCommands` inside `CommandsProvider`:
  the user chooses Light, Dark, or System from the command palette. Never draw an in-UI scheme switch.
- **Corners, density & typography.** Set via `extendTheme` / `defineTheme` (or `applyDensity`, `applyFont`,
  `applyHeadingFont`, `applyNumericFont` for targeted scopes). Twelve bundled OFL faces (`BUNDLED_FONT_IDS`) ship in
  `fonts.css`. Never write custom radii, paddings, font sizes or weights.
- **Sensory profile (`PROFILES`: `calm`, `balanced`, `vivid`).** Coordinate colour `tone`, motion (`applyKeptMotion`,
  `useKeptMotion` into `MotionProvider`, `MotionChoice` in settings — no custom or idle looping animations; opt-in
  tactile interactions such as `Button morph`/`pop`, `Switch bouncy`, `SpeedDial`, and `origin` container-expand obey the
  active preset and `MotionSettings`, settling calmly in `Calm`/`Minimal` and reduced motion, while opt-in `Button glass`
  over media falls back to opaque fills under `prefers-reduced-transparency` and `forced-colors`), and sound
  (`useKeptSound` into `<InteractionSound {...sound} pack={THEME.soundPack} />`, `<SoundSettings pack={THEME.soundPack} />`
  in settings — sounds answer commands/controls, never played by hand; all seven packs are synthesized in Web Audio with
  zero audio files).
- **Words & locale.** `<WordsProvider words={WORDS_BY_LANGUAGE[language]} locale={LOCALE_BY_LANGUAGE[language]}>` and
  `document.documentElement.lang = language`.

After a change, run `npx --no sigrid-audit` (or `npx --no sigrid-look` via the `sigrid-audit` / `sigrid-review` skills):
it verifies every OKLCH seed in `extendTheme`, `defineTheme` and `colorPalette` and measures computed contrast in light
and dark.
