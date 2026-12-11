# Instructions for coding agents

The interface of this app is built with `@acaprino/sigrid` and with nothing else: no component, class or stylesheet
of the app's own, and no other component library.

Before writing or changing anything of the interface, read `node_modules/@acaprino/sigrid/AGENTS.md` and follow it.
It is written from the toolkit's code at the version installed here, so it wins over what you remember of it. If
`node_modules` is not there yet, run `npm install` first.

## Where things are

When a view changes, keep the content people use as a reference recognizable. Follow one item across the change
and check that its name, relative order or scale still helps you find or compare it.

| | |
|---|---|
| `src/look.ts` | The theme: one `extendTheme(...)` object (base theme, brand colour, optional harmony/spot/density/fonts/frame) and the storage keys. Nothing else sets them |
| `src/main.tsx` | The entry file: puts the look on the page before the first paint |
| `src/App.tsx` | The frame, the places, the commands and the wiring every app has (palette, light and dark, motion, sound, Undo) |
| `src/Settings.tsx` | The person's choice of sound, motion and the language of the toolkit's words (English or Italian) |
| `src/app.css` | Tailwind and the toolkit's theme. Nothing is added to it |

An app made with the Sigrid app editor has the same project around one `src/App.tsx`, and its look in `src/main.tsx`.

## Commands

```bash
npm run dev                          # the app at http://localhost:5173/
npm run build                        # the types, then dist/
npm run check                        # sigrid-check: the sources against the toolkit's rules
npm run look                         # sigrid-look: starts the app, opens its pages at 390px and 1440px in light and in dark, and measures them
npm run audit                        # sigrid-audit: unified adherence scorecard (tokens, OKLCH theme contrast, scale/RTL, ADHD flow rules)
npx --no sigrid-catalog Button       # a component or a function of the toolkit: its entry, its props, its comment
npx --no sigrid-catalog --search-icons "scontrino"  # find an icon by meaning in English or Italian
npx --no sigrid-colors '#3f6dd7'     # what a colour gives as the app's colour, in light and in dark
```

A change to the interface is done when `npm run build`, `npm run audit` (`npm run check`) and `npm run look` all pass, and you have
said what you could not verify.
