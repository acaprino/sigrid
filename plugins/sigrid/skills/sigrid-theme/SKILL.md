---
name: sigrid-theme
description: Set or change the look of an app that uses the @acaprino/sigrid design system (Sigrid UI) - its colour system and theme, brand colour, accent and spot colour, light and dark mode, corners, density, typography and fonts, motion and animation, sounds, and the language of the toolkit's words. Use it before choosing a colour, a font, a radius, a spacing or an animation there, and whenever a theme, dark mode or a sound is asked for.
---

# The look of an app made with Sigrid

Nothing of the look is a class, a style or a stylesheet. It is set by functions of the toolkit, called once in the
entry file, from one constant. The table that says which function sets what is in
`node_modules/@acaprino/sigrid/AGENTS.md`, «The look of an app»: read it first, at the version installed.
`agents/starter/src/look.ts`, `main.tsx` and `App.tsx` in the same folder are the wiring to copy from.

Before calling a function, look it up: `npx --no sigrid-catalog colorTheme applyKeptScheme applyHeadingFont`
prints how each is called and the entry it is imported from. Do not guess an argument.

- **Colours & OKLCH themes.** One seed colour of the app's own, given to `colorTheme({ id, label, color, harmony, spot, sidebar, ground })` (preferred default: pure neutral gray surfaces `#fafafa`/`#111111` with `Balanced` tone, `monochromatic` harmony, and `glass` material; reserve `paletteTheme({ seed, combo })` only when tinted surfaces are explicitly requested). The engine computes every surface, ink, selection, spot and harmony token in both light and dark while holding WCAG 4.5:1 text and APCA |Lc| ≥ 65 on fills. Before adopting a colour, inspect its four harmonies and both schemes with `npx --no sigrid-colors '#rrggbb' [--harmony ...] [--tone ...]` (or `--base '#rrggbb'` for accents that pair with a page colour), or explore the 12-step OKLCH scale and presets in the showcase's **Colors generator** ⇄ **Theme gallery**. Never hand-pick shade arrays, write raw `--color-*` overrides, or put another hex anywhere in the app. Keep the accent for primary actions/selection, `spot` for "attention now" (due, unread, running), and user-chosen colours as 8px dots (`Dot`), never fills (R2, R10). Keep any theme/look `Inspector` to 4–5 essential choices upfront (appearance, accent, density, corners) and tuck harmonies, tones, presets, and surface tweaks inside closed `Disclosure` folds (R13).
- **Light and dark.** `applyKeptScheme` in the entry file and `useSchemeCommands` inside `CommandsProvider`: the
  person chooses from the palette. Draw no switch.
- **Artistic GUI directions (`AMBIENTS`).** When starting an app or prototype whose purpose, target or market calls for a coherent visual direction, pair `ambientTheme({ ambient, color })`, `ambientTone(ambient)` and `applyAmbient(root, ambient)` (plus its recommended `iconPack` in `IconProvider`): `neotokyo` (programming, DevOps, AI agents), `desk` (finance, trading, dense multi-panel ops), `corporate` (management, B2B, team work), `warm` (personal, lifestyle, consumer mobile), `focus` (productivity, ADHD calm), `editorial` (learning, knowledge, long-form reading), and `kinetic` (sport, fitness, nutrition). Every dial and brand `color` stays overridable; preview them live on all 15 apps in **App prototypes**.
- **Style directions (`DIRECTIONS`).** When the app needs another physics than the suite's desktop one (flat hairline cards, more room, larger controls), choose one direction in place of an ambient: `directionTheme({ direction, color })`, `directionTone(direction)` and `applyDirection(root, direction)`, with `directionById(direction)`'s `iconPack`, `soundPack`, `motion` and `frame` (`<AmbientShell frame={…}>`) at the app root. `neotokyo` (technical HUDs), `desk` (trading terminals and dense dashboards), `kinetic` (calm consumer apps on a phone), `clean` (quiet professional tools). With no direction the toolkit keeps the suite's desktop drawing. The app writes only the direction and its colour.
- **Corners, density.** `shape` on the theme; `applyDensity`. Never a radius or a padding of your own.
- **Typography.** `applyFont` for the interface, `applyHeadingFont` for the titles, `applyNumericFont` for tabular numeric figures (`Metric`, `Count`, `ProgressRing`, `Text numeric`, numeric `TableCell`, `Chart`). Sizes and weights come from
  `Text` and `Heading`: none is written. Twelve OFL faces (`BUNDLED_FONT_IDS`) ship in `fonts.css`: `instrument` (default), `plex`, `inter`, `lexend`, `atkinson`, `nunito`, `figtree`, `archivo`, `serif`, `exo`, `chakra` and `mono`.
- **Unified sensory profile (tone, motion, sound).** Coordinate colour `tone` (`calm`, `balanced`, `vivid`), motion (`applyKeptMotion`, `useKeptMotion` into `MotionProvider`, `MotionChoice` in settings — no custom or looping animations), and sound (`useKeptSound` into `InteractionSound`, `SoundSettings` in settings — sounds answer commands/controls, never played by hand).
- **Words.** The toolkit speaks English and Italian: `WordsProvider` with `WORDS_BY_LANGUAGE[language]` and
  `LOCALE_BY_LANGUAGE[language]`, and the page's `lang`. A language Sigrid lacks is added to Sigrid, not to the app.

After a change, run `npx --no sigrid-audit` (or `npx --no sigrid-look` via the `sigrid-audit` / `sigrid-review` skills): it verifies every OKLCH theme seed and measures computed contrast in light and dark, which is where hand-picked colours fail.
