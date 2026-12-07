# Sigrid UI plugin

Start, build, theme and review React apps built with [`@acaprino/sigrid`](https://github.com/acaprino/sigrid).

The plugin bundles four short skills that send the coding agent to the toolkit's own instructions, component catalogue, starter and checks at the version installed in the project:

- `sigrid` — build or edit screens with `AppShell`, Sigrid primitives, components, assemblies and `Icon`.
- `sigrid-new-app` — scaffold a new React + Vite + Tailwind 4 app or UI mockup with `sigrid-new`.
- `sigrid-theme` — configure colours, harmony, light and dark scheme, corners, density, typography, motion, sounds and language.
- `sigrid-review` — run `sigrid-check` and `sigrid-look`, fix findings in code and review screens against Sigrid's design laws.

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
