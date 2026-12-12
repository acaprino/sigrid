---
name: sigrid-new-app
description: Scaffold a new React app, prototype or UI mockup with @acaprino/sigrid in a new or empty folder. Use sigrid for changes to an existing app.
---

# Start a Sigrid app

## Choose the source

Use the project's requested release or existing installation. Check the target folder first.
`sigrid-new` refuses to overwrite a non-empty directory. Stop on any failure. Never continue installation
in a pre-existing project after the generator refuses it. Keep an existing app and follow its instructions.

From a project with Sigrid installed, run

```bash
npm exec --no -- sigrid-new ../my-app --name "My app" --color '#00857a' &&
  cd ../my-app && npm install
```

From scratch, copy the `acaprino-sigrid-<version>.tgz` URL for the requested or latest
[GitHub release](https://github.com/acaprino/sigrid/releases). Set `TARBALL` to that URL and run

```bash
npm exec --yes --package="${TARBALL:?Set TARBALL to the Sigrid release URL}" -- sigrid-new my-app --name "My app" &&
  cd ./my-app && npm install
```

Use a local release archive if the network is unavailable. Pass `--toolkit` explicitly for a local
tarball or built checkout. Relative dependency paths resolve from the new app. If no generator is
available, report what is missing and avoid recreating the starter from memory.

## Wire the first screen

After the command sequence succeeds, read the generated `AGENTS.md` and the installed
`node_modules/@acaprino/sigrid/AGENTS.md`. Use `npm run dev` to try the app.

- Set the theme and brand seed in `src/look.ts`. Preview it with `npm exec --no -- sigrid-colors '#00857a'`.
  Follow `sigrid-theme` for the icon pack and frame.
- Replace the sample steps in `src/App.tsx`. Keep the providers, palette, Undo and saved preferences.
  Follow `sigrid` to find the right controls and examples. Mockups can use local sample data.
- Give new destinations addresses and update `sigrid-look.config.json`. Keep one recognizable reference
  when moving between views, as in `agents/examples/wallet.tsx`.

An editor export is already a project. Its look lives in `src/main.tsx` and screens in `src/App.tsx`.
Use its own instructions and exercise the state-driven screens separately.

## Check the result

Follow the generated instructions. Use the installed `docs/checks.md` when available to read the report.
Verify the first task, navigation and Undo on a phone-sized and wide screen. Report the project path,
how to run it and what you could and could not verify.
