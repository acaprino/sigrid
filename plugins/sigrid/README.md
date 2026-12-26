# Sigrid UI plugin

Sigrid's optional plugin guides coding agents working on React apps with
[`@acaprino/sigrid`](https://github.com/acaprino/sigrid). It ships separately from the UI package.
Install it in the agent host. Install the toolkit in the app. A project can also use its own
`AGENTS.md` or `CLAUDE.md` to point agents to `node_modules/@acaprino/sigrid/AGENTS.md`.

| Task | Skill | Example request |
|---|---|---|
| Start in an empty folder | [`sigrid-new-app`](skills/sigrid-new-app/SKILL.md) | Create a Sigrid app for tracking invoices with a list and a detail screen. |
| Change an existing screen | [`sigrid`](skills/sigrid/SKILL.md) | Add an Archive command and offer Undo from the notice. |
| Compare frames or review an Antidraw layout | [`sigrid-canvas`](skills/sigrid-canvas/SKILL.md) | Compare the phone and tablet frames and summarize the selected comments. |
| Document a repository | [`sigrid-diagrams`](skills/sigrid-diagrams/SKILL.md) | Trace one feature through the four C4 levels and cite each dependency. |
| Change appearance or preferences | [`sigrid-theme`](skills/sigrid-theme/SKILL.md) | Apply Ashfall and preview the brand colour in light and dark. |
| Run as a native app in Tauri | [`sigrid-native`](skills/sigrid-native/SKILL.md) | Wrap the app for macOS and Android, with the system's menus, bars and share sheet. |
| Review usability | [`sigrid-review`](skills/sigrid-review/SKILL.md) | Review the payment flow at phone and desktop widths without editing it. |
| Report measured coverage | [`sigrid-audit`](skills/sigrid-audit/SKILL.md) | Audit the configured pages and list any skipped checks. |

## From a repository to a diagram

Try “Use sigrid-diagrams to document the order flow. Show the four C4 views and the sequence of calls.
Verify each dependency in the source and flag missing evidence.” The agent can inspect repositories
in any language. The optional generator checks source locations and builds Markdown without executing
the target project. The agent checks what each reference establishes.

To try the bundled example in a Sigrid toolkit checkout, run the following from the repository root.

```sh
skill=plugins/sigrid/skills/sigrid-diagrams
node "$skill/scripts/c4.mjs" < "$skill/examples/catalog.json"
```

Read the [skill](skills/sigrid-diagrams/SKILL.md) for the input format. The output shows how
`sigrid-catalog --search` gets from a command to word matching. In a Sigrid app pass the result
to a Markdown reader with `diagramPlugin` from `@acaprino/sigrid/graph` when that export is available.

## From a Sigrid Canvas selection

Use `sigrid-canvas` with a `sigrid-canvas.json` file from **Canvas → Agent handoff**. For example, ask the agent to
read the selected frame’s comments and identify what to test on a phone. The toolkit’s `docs/design-canvas.md`
describes the optional MCP command for Codex and other clients. The command ships with the toolkit.
The plugin never starts it automatically. Follow the guide in the installed version.

## With Tauri

The [`tauri-app-builder`](https://github.com/acaprino/tauri-app-builder) plugin supplies the native skeleton of a
Tauri 2 app (`src-tauri`, capabilities, haptics, the Android and iOS targets), with a `--ui sigrid` profile.
`sigrid-native` works beside it. It is a separate plugin and optional: install it only for an app that runs in Tauri.

```text
/plugin marketplace add acaprino/tauri-app-builder
/plugin install tauri-app-builder@tauri-app-builder
```

## In the app

Run `node -p "require.resolve('@acaprino/sigrid/package.json')"` in the workspace that depends on Sigrid.
The installed package supplies `AGENTS.md`, `llms.txt`, the examples and the local commands. For an older
release, use its own command help and available options.

```bash
npm exec --no -- sigrid-catalog Button useCommand ToastItem
npm exec --no -- sigrid-catalog Avatar AvatarGroup AvatarPicker
npm exec --no -- sigrid-catalog Chat Inquiry ChainOfThought AgentSteering
npm exec --no -- sigrid-catalog GenerativeSurface generativePlugin SIGRID_GENERATIVE
npm exec --no -- sigrid-catalog MaterialSurface GraphCanvas
npm exec --no -- sigrid-catalog Diagram diagramPlugin validateDiagram
npm exec --no -- sigrid-catalog --search-icons "scontrino"
npm exec --no -- sigrid-audit --help
```

For interface work, the skills use “How to apply the rules” in the installed `DESIGN.md`. Start there for shared
behaviour, theme defaults and the role of each guide. Follow the installed APIs for that version.

For collapsible details and secondary actions, use “Summaries and secondary actions” in
`docs/patterns.md` and “Row actions and summaries” in `docs/reference.md`. Ashfall and Meridian
set different defaults. Check explicit component choices before suggesting a change.

For “add a popup”, follow “Feedback and overlays” in the installed `docs/screen-rules.md`. Specify what
should appear, who opens it, how long it matters and whether the person must decide before continuing.

For streaming UI, see `docs/ai-documents.md`. Use `SIGRID_GENERATIVE.prompt()` for standalone panels and
`.prompt({ mode: 'fenced' })` in Chat. Define allowed intents, validation and confirmations in the app.
The `/generative/core` entry supports parsing without React.

Use “Choose a part by its job” in the installed `AGENTS.md` and the examples in `docs/screen-rules.md`.
The showcase groups a single display (`Avatar`) under Primitives, a local composition (`AvatarGroup`)
under Components and the full selection task (`AvatarPicker`) under Assemblies. Layouts covers the app
frame. Use the import printed by the installed catalogue, including dedicated entries such as `/avatar-picker`.

For an app header, try “Use the Node pulse background if my installed version supports it and
check the still view.” The theme skill uses `MaterialSurface` and the installed `docs/motion.md`.
For a codebase with checkout, try “Trace an order from the UI to persistence. Give me a C4 container
diagram and a sequence diagram in separate sigrid-diagram fences. Cite the file and symbol for each hop.
List gaps separately.” Use the installed `docs/diagrams.md` and `agents/diagrams.md` when available.

Use `GraphCanvas` for a map that people navigate. Try “Draw our services
as a diagram with kinds in colour, the trust boundary as an area and the request as a running flow.”

Follow [the audit skill](skills/sigrid-audit/SKILL.md) and the installed `docs/checks.md` when available.
Use a trusted preview and isolated test data. Review and audit requests leave the project and real data unchanged.
Older versions such as v0.0.34 need the separate browser report and lack `--no-serve`.

## Install

### Claude Code

```text
/plugin marketplace add acaprino/sigrid
/plugin install sigrid@sigrid
```

To enable the plugin for a Claude Code project, merge these keys into `.claude/settings.json`.

```json
{
  "extraKnownMarketplaces": { "sigrid": { "source": { "source": "github", "repo": "acaprino/sigrid" } } },
  "enabledPlugins": { "sigrid@sigrid": true }
}
```

### Antigravity

Download `sigrid-plugin-<version>.zip` from [GitHub Releases](https://github.com/acaprino/sigrid/releases), extract it to a folder (for example `./sigrid`), and install it:

```bash
agy plugin install ./sigrid
```

From a local clone of the repository:

```bash
agy plugin install ./plugins/sigrid
```

### Codex

```bash
codex plugin marketplace add acaprino/sigrid &&
  codex plugin add sigrid@sigrid
```

To pin a specific release tag, pass `--ref v<version>` to `codex plugin marketplace add`.

### OpenCode

```bash
opencode plugin add 'github:acaprino/sigrid#main::path:plugins/sigrid'
```

To pin a release tag, replace `#main` with `#v<version>`. You can also add the entry under `"plugins"` in `opencode.json`.

### Pi, DeepSeek Harness and Hermes Agent

From the Sigrid checkout, run `pi install ./plugins/sigrid` for Pi. DeepSeek requires pnpm on PATH. Run `dsh plugin --profile tui add "file:$PWD/plugins/sigrid"` and start dsh with the same profile.

Hermes installs from Git. Give it the absolute file URL of the committed checkout and the plugin's subdirectory. For example, for a checkout at `/projects/sigrid`, run:

```sh
hermes plugins install 'file:///projects/sigrid#plugins/sigrid' --enable
```

All three hosts receive the skills in this directory.

The [suite compatibility record](https://github.com/acaprino/mukade/blob/develop/docs/verification/harness-support.md) names the last version that passed the live installation, removal and process tests.
