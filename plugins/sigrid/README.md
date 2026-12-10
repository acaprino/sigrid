# Sigrid UI plugin

Start, build, theme and review React apps built with [`@acaprino/sigrid`](https://github.com/acaprino/sigrid).

The plugin bundles five short skills that send the coding agent to the toolkit's own instructions, component catalogue, starter and checks at the version installed in the project:

- `sigrid` — build or edit screens with `AppShell`, Sigrid primitives, components, assemblies, `Icon` and the 5 ADHD-first flow principles.
- `sigrid-new-app` — scaffold a new React + Vite + Tailwind 4 app or UI mockup with `sigrid-new`.
- `sigrid-theme` — configure OKLCH single-seed colours, harmony, light and dark scheme, corners, density, typography, sensory profile (tone, motion, sounds) and language.
- `sigrid-review` — run `sigrid-audit` / `sigrid-check` / `sigrid-look`, fix findings in code and review screens against Sigrid's design laws.
- `sigrid-audit` — audit an app's full adherence to Sigrid's design rules (R1–R14), OKLCH colour/theme system, scale/RTL hygiene and the 5 ADHD-first flow principles with a pass/fail scorecard.

## Install

### Claude Code

```text
/plugin install sigrid --marketplace acaprino/sigrid
```

Or add the marketplace and install in two steps:

```text
/plugin marketplace add acaprino/sigrid
/plugin install sigrid@sigrid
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
codex plugin marketplace add acaprino/sigrid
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
