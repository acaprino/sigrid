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

- **Colours.** One colour of the app's own, given to `colorTheme`; every token comes from it, in light and in
  dark. See what a colour gives before choosing it: `npx --no sigrid-colors '#rrggbb'` (the three spots that go
  with it and every token in both schemes), or `--base '#rrggbb'` for the accents that go with a page colour. Keep
  the colour as written with `tone: presetTone('balanced')`. No other colour is written anywhere in the app.
- **Light and dark.** `applyKeptScheme` in the entry file and `useSchemeCommands` inside `CommandsProvider`: the
  person chooses from the palette. Draw no switch.
- **Corners, density.** `shape` on the theme; `applyDensity`. Never a radius or a padding of your own.
- **Typography.** `applyFont` for the interface, `applyHeadingFont` for the titles. Sizes and weights come from
  `Text` and `Heading`: none is written. Only the fonts in the toolkit's `fonts.css` are shipped.
- **Motion.** The person's choice, kept between visits: `applyKeptMotion`, `useKeptMotion` into `MotionProvider`,
  `MotionChoice` in the settings. No animation of your own, and none that loops.
- **Sound.** `useKeptSound` into `InteractionSound`, mounted once, and `SoundSettings` in the settings. Sounds
  answer what a command or a control does; play none by hand.
- **Words.** The toolkit speaks English and Italian: `WordsProvider` with `WORDS_BY_LANGUAGE[language]` and
  `LOCALE_BY_LANGUAGE[language]`, and the page's `lang`. A language Sigrid lacks is added to Sigrid, not to the app.

After a change, run `npx --no sigrid-look` on the pages (the `sigrid-review` skill): it measures the contrast of
the text in light and in dark, which is where a colour chosen by eye fails.
