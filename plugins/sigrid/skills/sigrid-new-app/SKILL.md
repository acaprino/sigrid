---
name: sigrid-new-app
description: Scaffold a new React app, prototype or UI mockup with @acaprino/sigrid in a new or empty folder. Use sigrid for changes to an existing app.
---

# Start a Sigrid app

For a prototype from Antidraw, use `sigrid-canvas` and the workflow in `docs/design-canvas.md` when available.
In Canvas, compare the dimensions of matching example screens, and match components Antidraw names after their files by hand. Treat a published `canvas.json` as
layout data only. Build the requested screens in the app’s React source using the installed toolkit.

For a launcher prototype start from scenario `case-121`. Look up `ActionLauncher`, `ActionKeys`, `ActionMatrix` and `CommandPalette` before choosing the level of composition.
See “Paired choices and quick launch” in the installed `docs/patterns.md` when available.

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

Start with visible actions and the shortest working form. Add optional details per component
as described in “Summaries and secondary actions” in the installed `docs/patterns.md`.
Choose rail search, grouped menus and count indicators separately. Keep primary commands in view.
Check the chosen theme's `rowActions` and `summaryWhen` in “Row actions and summaries” in the installed
`docs/reference.md`. Use a component override for a single exception.

After installation, locate the toolkit from the new app with
`node -p "require.resolve('@acaprino/sigrid/package.json')"`. Read the generated `AGENTS.md` and the
toolkit's `AGENTS.md` and `docs/screen-rules.md` when available. Use `npm run dev` to try the app.

- Set the theme and brand seed in `src/look.ts`. Preview it with `npm exec --no -- sigrid-colors '#00857a'`.
  Use “How to apply the rules” and “Native-First GUI Craft” in the installed `DESIGN.md`. The starter uses native-first
  Ashfall (`SYSTEM_FONT` with OS hinting, `0em` UI tracking `<= 16px`, Lucide icons with their own `2` stroke at full
  contrast and defined panes). The app owns the frame.
  Follow `sigrid-theme` for the icon pack and type scale. Choose heading size by role and
  level by outline. Keep one page heading, at most one solid primary per region and none in menus.
  Follow “Reading and copying text” in the installed `docs/reference.md`. Use natural case,
  `Text numeric` for amounts and `Text mono` for identifiers. Keep essential values visible.
  Test a long translation and filename in a narrow pane at 200% text. Check copying and
  access to the full value without hover.
- Replace the sample steps in `src/App.tsx`. Keep the providers, palette, Undo and saved preferences.
  Follow `sigrid` to choose a primitive for one control, a component for a local need or an assembly
  for a whole task. Match each choice, amount, filter and rating to “Choose the control by the need” in the
  installed `docs/screen-rules.md` when available. Keep the starter layout unless the task needs a different frame. For example, run
  `npm exec --no -- sigrid-catalog Textarea PromptInput Chat defineChatCard Inquiry PermissionRequest RequestField ChainOfThought MatchReview ActionChecklist ArtifactCard ActionReceipt createDiagramPlugin`
  (plus `GenerativeSurface generativePlugin createGenerativeCharts createGenerativeDiagrams` from
  `@acaprino/sigrid/generative` when an AI assistant streams structured UI) and use the installed import for each
  part you need. Mockups can use local sample data.
- Follow “Feedback and overlays” in `docs/screen-rules.md` from the first working flow. Reuse the starter's
  `Toasts` for Undo. Keep a failed save beside the work in `Note` with a retry. Reserve `ConfirmDialog` for
  a sensitive or irreversible commitment such as permanent deletion. Verify that cancelling leaves the draft intact.
- For AI panels and chats follow `docs/ai-documents.md` (39 core `SIGRID_GENERATIVE` parts, 7 opt-in chart adapters,
  opt-in `createGenerativeDiagrams({ Diagram })`). Use ordered `ChatMessage.parts` and `Chat.cards` (`defineChatCard`),
  pass `generativePlugin` and `diagramPlugin` / `createDiagramPlugin` in `Chat.plugins`, and pair Chat with
  `SIGRID_GENERATIVE.prompt({ mode: 'fenced' })`. Use `Popover(label, body)` for optional text if listed in the prompt.
  Leave essential facts visible. Keep `ActionReceipt` host-only (never generated by a model). Start read-only and
  connect only approved intents through `actions` and `onAction`.
- Keep motion off by default. Share `MOTION` from `src/look.ts` between `applyKeptMotion` before paint,
  `useKeptMotion` in the app and the settings screen. Let controls inherit `MotionProvider` and check
  their built-in cues in the installed `docs/motion.md` before adding any effect.
- For table ranges, slider readouts and adjustable bottom panes, use “Direct manipulation” in the
  installed `docs/patterns.md`. Check the keyboard path before enabling motion.
- For a requested app or website background, check `sigrid-catalog MaterialSurface` and `docs/motion.md`
  in the installed toolkit. A supported `node-pulse` texture can illustrate a network on a welcome screen.
- Keep the starter's `Places` around the screens and import each new screen in `App.tsx`, never with `React.lazy`:
  a place then changes at once and comes back as it was left (R15).
- Give new destinations addresses and update `sigrid-look.config.json`. Keep one recognizable reference
  when moving between views, as in `agents/examples/wallet.tsx`.
- Use one destination ID in every form of navigation. Start with one action and one read-only item
  when the task needs both. Check that the action is clear on touch. For asynchronous work, show
  the stage or measured progress even when motion and colour are unavailable. Follow “Actions,
  progress and navigation” in the installed `docs/screen-rules.md`.

For a native Tauri 2 desktop
and mobile app, scaffold with the separate `tauri-app-builder` plugin (`--ui sigrid`; where the host lacks it, say so
and name it) and keep one `<TauriNative />` at the
root (using `@acaprino/sigrid/tauri` hooks and `TAURI_PERMISSIONS` rather than ad-hoc Tauri IPC).

## Check the result

Follow the generated instructions. Use the installed `docs/checks.md` when available to read the report.
Verify that `own-class` ran. Inspect interactive rows at rest, on hover, keyboard focus, active press and
selection where supported. Follow “Measure a state after an interaction” for highlight spacing.
Verify the first task, navigation, 100% desktop DPI crispness (text, 16px icons, pane dividers and bordered fields) and Undo on a phone-sized and wide screen. Try the first action with
motion off, after enabling it in Settings and with system reduced motion. Report the project path,
how to run it and what you could and could not verify.
