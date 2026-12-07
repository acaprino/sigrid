---
name: sigrid-new-app
description: Start a new app, a prototype or a UI mockup with the @acaprino/sigrid design system (Sigrid UI) when the folder has no app yet. Use it when asked to create, scaffold, bootstrap or mock up an app, a screen or a prototype "with Sigrid", before writing any project file by hand.
---

# Start an app with Sigrid

Do not write a project by hand, and do not start from a generic Vite or Next template: the toolkit writes its own
starter, already wired and already passing its checks.

## 1. Write the project

- In a project that already has `@acaprino/sigrid` installed: `npx --no sigrid-new ../my-app --name "My app"`.
- From nothing: take the package of the release the person names, or the latest on
  `https://github.com/acaprino/sigrid/releases` (`acaprino-sigrid-<version>.tgz`), and run
  `npx --yes --package <the URL of that file> sigrid-new my-app --name "My app"`.
- `--color '#rrggbb'` sets the app's seed colour (preview it in light and dark first with `npx --no sigrid-colors '#rrggbb'` or the showcase's Colors generator); without it, change it later in `src/look.ts`.

The command writes files and runs nothing. If it cannot run (no network, no release), say so and stop: do not
rebuild the starter from memory.

## 2. Install and read

`cd my-app && npm install`, then read the `AGENTS.md` the command wrote, and from it
`node_modules/@acaprino/sigrid/AGENTS.md`, which is the toolkit's instructions at the version installed: «Start a
new app» says what each file of the starter is for.

## 3. Make it the app that was asked

When laying out related screens, choose the reference people will follow between them. The payee and amount in
`agents/examples/wallet.tsx` carry a person from bill review to receipt.

- The look (colour, spot, corners, density, fonts) is `src/look.ts` and nothing else: the `sigrid-theme` skill.
- The first screen is a placeholder. Replace it with the app's screens, one place with its own address for each,
  and keep the wiring around it (the commands and their palette, light and dark, motion, sound, Undo): the `sigrid`
  skill.
- For a mockup, the screens hold sample data written in the file; the parts are still the toolkit's, never drawn
  by hand.

## 4. Check

`npm run build`, `npx --no sigrid-audit`, `npm run check` and `npm run look` (it starts the app itself) all pass before the work is
reported: use the `sigrid-audit` or `sigrid-review` skill. Say what you could not verify.

A person who wants to lay screens out by hand first can use the app editor of the showcase (`builder.html`) and
export: the export is the same project.
