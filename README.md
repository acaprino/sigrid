<p align="center">
  <img src="showcase/favicon.svg" width="96" height="96" alt="Sigrid UI">
</p>

<h1 align="center">Sigrid UI</h1>

<p align="center"><strong>Calm, ADHD-first React UI built for humans and coding agents.</strong></p>

<p align="center">
  <a href="https://github.com/acaprino/sigrid/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/acaprino/sigrid/ci.yml?branch=main&amp;style=flat-square&amp;label=CI"></a>
  <a href="https://github.com/acaprino/sigrid/actions/workflows/release.yml"><img alt="Release workflow status" src="https://img.shields.io/github/actions/workflow/status/acaprino/sigrid/release.yml?branch=main&amp;style=flat-square&amp;label=Release"></a>
  <a href="https://github.com/acaprino/sigrid/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/acaprino/sigrid?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/github/license/acaprino/sigrid?style=flat-square"></a>
  <a href="package.json"><img alt="React 19" src="https://img.shields.io/badge/React-19-202522?style=flat-square&amp;logo=react&amp;logoColor=61DAFB"></a>
  <a href="tsconfig.json"><img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript-5.9-202522?style=flat-square&amp;logo=typescript&amp;logoColor=3178C6"></a>
  <a href="package.json"><img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-202522?style=flat-square&amp;logo=tailwindcss&amp;logoColor=06B6D4"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#use-with-an-ai-agent">Use with an AI agent</a> ·
  <a href="#cli-tools">CLI tools</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#run-the-showcase">Showcase</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="https://github.com/acaprino/sigrid/issues/new">Report a bug</a>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-colors-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-colors-light.png">
        <img src="docs/images/showcase-colors-light.png" alt="Color system: four colour-wheel harmonies, brand colour picker, spot colour, sidebar styles, surface tint, and live preview.">
      </picture>
      <br>
      <strong>Color system &amp; harmonies</strong> — One brand hex generates contrast-verified light and dark tokens across 4 wheel harmonies.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-icons-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-icons-light.png">
        <img src="docs/images/showcase-icons-light.png" alt="Icons navigator: 8 official icon packs with bilingual English and Italian search by meaning.">
      </picture>
      <br>
      <strong>8 official icon packs</strong> — Dreamdiver default plus 2 Sigrid originals and 5 shadcn-aligned sets, searchable in EN/IT.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-motion-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-motion-light.png">
        <img src="docs/images/showcase-motion-light.png" alt="Motion controls: Fluent and CSS easing curves, motion presets, and English/Italian switcher in the Look sidebar.">
      </picture>
      <br>
      <strong>Motion, easing &amp; locale</strong> — Opt-in Fluent 2 curves, presets, and built-in English and Italian UI copy.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-builder-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-builder-light.png">
        <img src="docs/images/showcase-builder-light.png" alt="Visual app editor: drag Sigrid components into AppShell regions, tune themes, and export clean React code.">
      </picture>
      <br>
      <strong>Visual app editor</strong> — Assemble screens in <code>AppShell</code>, switch Phone/Tablet/Laptop/Native previews, and export checked React code.
    </td>
  </tr>
</table>

## Why Sigrid

- **ADHD-first calm interface.** Neutral surfaces, monotonic surface elevation, one solid primary action per region, and shared controls that never move (`DESIGN.md` rules R1–R14).
- **Made for coding agents.** Ships `AGENTS.md`, `llms.txt`, a source-generated component catalogue, starter scaffolding, a multi-agent plugin, and two automated design checks inside the package itself.
- **Browser, mobile, and Tauri 2.** `AppShell` adapts from desktop to 390 px phone layouts with 44 px touch targets and 16 px coarse-pointer inputs; `@acaprino/sigrid/tauri` adds native window controls, dialogs, haptics, and back navigation.
- **One colour, complete theme engine.** Pass a single brand hex and a wheel harmony (`monochromatic`, `complementary`, `analogous`, `tetradic`) to generate contrast-verified light and dark tokens, paired with 8 official icon packs and opt-in motion and sound.
- **Unified interactions and EN/IT copy.** Declare actions once with `useCommand` for buttons, keyboard shortcuts, the command palette (`Ctrl+K`, with fuzzy search, nested pages, recents, and calm async row status), distant cues, and `Z`-key Undo; every built-in label ships in English and Italian via `WordsProvider`.

## Quick start

Requires **Node.js 22.13+ (22.x)** or **Node.js 24** with `npm`. `sigrid-new` scaffolds a React 19, Vite, and Tailwind CSS 4 app with the frame, theme, commands, `AGENTS.md`, and checks already wired.

```bash
npx --yes --package https://github.com/acaprino/sigrid/releases/download/v0.0.22/acaprino-sigrid-0.0.22.tgz sigrid-new my-app --name "My app" --color '#00857a'
cd my-app
npm install
npm run dev
```

Open `http://localhost:5173`. Select **Done** to finish the first step, press **Z** to undo it, or press **Ctrl+K** to open the command palette (including Light, Dark, and System theme switching). Change the brand colour, harmony, corners, density, or fonts in `src/look.ts`.

Try a Sigrid primitive inside any screen — `onAction` wires busy state, `undo` offers reversal via `Toasts` and `Z`, and `confirmText` confirms in place without layout shift:

```tsx
import { useState } from 'react'
import { Button } from '@acaprino/sigrid/primitives'

export function ReadyButton() {
  const [ready, setReady] = useState(false)
  return (
    <Button
      onAction={() => setReady(true)}
      undo={{ label: 'Marked ready', run: () => setReady(false) }}
      confirmText="Done"
    >
      {ready ? 'Ready' : 'Mark ready'}
    </Button>
  )
}
```

<details>
<summary><strong>Add Sigrid to an existing React 19 app (or local clone)</strong></summary>

`@acaprino/sigrid` is distributed through [GitHub Releases](https://github.com/acaprino/sigrid/releases) rather than npm. Install the release tarball directly:

```bash
npm install https://github.com/acaprino/sigrid/releases/download/v0.0.22/acaprino-sigrid-0.0.22.tgz
```

Or build from a local checkout next to your app:

```bash
git clone https://github.com/acaprino/sigrid.git
cd sigrid
npm ci
npm run build
```

Then depend on `"@acaprino/sigrid": "file:../sigrid"` in your app's `package.json`.

For Tailwind CSS 4 setup, use [agents/starter/src/app.css](agents/starter/src/app.css) as your reference. See the [setup guide](docs/reference.md#use-it) for theme initialization and [release verification](docs/reference.md#use-a-release) for SHA-256 checksums and `provenance.json`.

</details>

## Use with an AI agent

> [!IMPORTANT]
> Everything an agent needs ships inside `node_modules/@acaprino/sigrid/` at the exact version installed in your app — no external docs server, no stale memory, and no hand-written CSS classes.

Sigrid works out of the box with **Claude Code**, **Antigravity**, **Codex**, **OpenCode**, **Cursor**, and any agent that reads `AGENTS.md` or `llms.txt`.

### 1. Install the official agent plugin (recommended)

The multi-agent plugin in [plugins/sigrid](plugins/sigrid/README.md) bundles four focused skills that always delegate to the installed package's own rules, catalogue, and checks:

| Skill | When the agent uses it |
| --- | --- |
| `sigrid` | Build or edit screens with `AppShell`, primitives, components, assemblies, and `Icon`. |
| `sigrid-new-app` | Scaffold a new React + Vite + Tailwind 4 app or prototype with `sigrid-new`. |
| `sigrid-theme` | Configure colours, wheel harmony, light/dark scheme, corners, density, typography, motion, sound, and language. |
| `sigrid-review` | Run `sigrid-check` and `sigrid-look`, fix findings in code, and audit screens against Sigrid's design laws. |

**Claude Code**

```text
/plugin install sigrid --marketplace acaprino/sigrid
```

<details>
<summary><strong>Enable automatically for a whole team (.claude/settings.json)</strong></summary>

```json
{
  "extraKnownMarketplaces": {
    "sigrid": { "source": { "source": "github", "repo": "acaprino/sigrid" } }
  },
  "enabledPlugins": { "sigrid@sigrid": true }
}
```

</details>

**Antigravity**

```bash
curl -LO https://github.com/acaprino/sigrid/releases/download/v0.0.22/sigrid-plugin-0.0.22.zip
unzip sigrid-plugin-0.0.22.zip -d sigrid
agy plugin install ./sigrid
```

*(From a local clone of this repo: `agy plugin install ./plugins/sigrid`.)*

**Codex**

```bash
codex plugin marketplace add acaprino/sigrid --ref v0.0.22
codex plugin add sigrid@sigrid
```

**OpenCode**

```bash
opencode plugin add 'github:acaprino/sigrid#v0.0.22::path:plugins/sigrid'
```

### 2. Zero-plugin setup (`AGENTS.md`, Cursor, custom harnesses)

No plugin is required. Projects created with `sigrid-new` or exported from the visual app editor already contain `AGENTS.md` and `CLAUDE.md` wired to the toolkit.

For an existing app, add these two lines to your project's `AGENTS.md` (or `CLAUDE.md` / system prompt):

```markdown
For any interface work read `node_modules/@acaprino/sigrid/AGENTS.md` first and follow it.
After a change run `npx --no sigrid-check`, then `npx --no sigrid-look` on the pages you changed.
```

Tools that consume a machine index can read `node_modules/@acaprino/sigrid/llms.txt`.

### 3. Ready-to-use prompts

<details>
<summary><strong>Prompt: start a new app from scratch</strong></summary>

```text
Create a new app with the Sigrid UI system in the folder my-app:
1. Run: npx --yes --package https://github.com/acaprino/sigrid/releases/download/v0.0.22/acaprino-sigrid-0.0.22.tgz sigrid-new my-app --name "My app"
2. cd my-app, npm install, then read AGENTS.md and follow it.
3. Build this: <what the app does, its screens, who uses it>.
4. Before you report, npm run build, npm run check and npm run look must pass. Say what you could not verify.
```

</details>

<details>
<summary><strong>Prompt: add or update a screen in an existing app</strong></summary>

```text
Read node_modules/@acaprino/sigrid/AGENTS.md and follow it.
Add this screen: <what it shows and what a person does on it>.
When the context changes, identify what the person follows and keep that reference recognizable in both states.
Look every component up with npx --no sigrid-catalog before using it, write no class of your own,
and run npm run check and npm run look before you report.
```

</details>

### 4. How the agent self-checks

```mermaid
flowchart LR
  A["1. Scaffold (sigrid-new)"] --> B["2. Read AGENTS.md & patterns"]
  B --> C["3. Look up APIs & icons (sigrid-catalog)"]
  C --> D["4. Compose screen (AppShell + parts)"]
  D --> E{"5. Static rules (sigrid-check)"}
  E -- "exit 1: fix code" --> D
  E -- "exit 0" --> F{"6. Browser audit (sigrid-look)"}
  F -- "exit 1: fix code" --> D
  F -- "exit 0" --> G["Done & report"]
```

## CLI tools

Every installed copy of `@acaprino/sigrid` provides five CLI binaries (lookup, colour, and check commands support `--json` for structured agent output):

| Command | Purpose |
| --- | --- |
| `sigrid-new` | Scaffold a ready-to-run app from `agents/starter` with theme, commands, `AGENTS.md`, and checks preconfigured. |
| `sigrid-catalog` | Look up exact imports, props, hooks, and types from source (`agents/catalog.json`), search icons by EN/IT meaning (`--search-icons`), or list the 9 icon packs (`--packs`). |
| `sigrid-colors` | Preview all 4 wheel harmonies (`--harmony`), tone presets (`--tone`), and contrast-solved light/dark tokens for any `#rrggbb` brand colour. |
| `sigrid-check` | Static source check against `DESIGN.md` (raw colours, palette classes, off-scale dimensions, gradients, emojis, mixed `command`/`onClick`, card nesting, plus `own-class` to forbid custom CSS classes). |
| `sigrid-look` | Opens each page in an existing browser (Playwright, Chrome, or Edge — downloads nothing) at 390 px and 1440 px in Light and Dark to verify type sizes, weights, spacing, radii, inline styles, contrast, touch targets, overflow, single primary button, and surface order. |

```bash
# Look up components, hooks, icons, and colour harmonies (never guess props)
npx --no sigrid-catalog Button applyKeptScheme ToastItem
npx --no sigrid-catalog --search-icons "receipt"
npx --no sigrid-catalog --packs
npx --no sigrid-colors '#00857a' --harmony complementary

# Verify sources and rendered pages (configured in starter as npm run check / npm run look)
npx --no sigrid-check
npx --no sigrid-look http://localhost:5173/ --serve 'npm run dev'
```

> [!TIP]
> Always pass `--no` to `npx` when running Sigrid binaries inside an app: because `@acaprino/sigrid` is not on npm, `--no` prevents `npx` from fetching an unrelated package with the same name. For screens behind an interaction (open dialogs, drawers, multi-step flows), call `auditPage` from `@acaprino/sigrid/page-audit` inside a Playwright test.

## Architecture

Sigrid is organized into four strict levels where no layer imports from a higher one (`test/layers.test.ts`), alongside the adaptive app frame and optional Tauri 2 host adapter:

```mermaid
flowchart TD
  G["Ground (@acaprino/sigrid) · Theme engine, tokens, EN/IT words, motion, sound"]
  P["Primitives (/primitives) · Ark UI + Park UI recipes, layout, Icon"]
  C["Components (/components) · FormField, ItemList, DateField, Toasts, PreviewCard"]
  L["App Frame (/layout) · AppShell, Sidebar, TitleBar, BottomTabs, ReadingLayout"]
  A["Assemblies (/assemblies + feature entries) · CommandPalette, Table, Chart, Graph, Terminal"]
  T["Desktop & Mobile Host (/tauri) · Window controls, native dialogs, haptics, back nav"]

  G --> P --> C --> L --> A
  G --> T
```

<details>
<summary><strong>Package entry points &amp; 8 official icon packs</strong></summary>

| Entry | Contents |
| --- | --- |
| `@acaprino/sigrid` | Theme engine (`colorTheme`, `applyTheme`, `applyDensity`), typography, motion, `WordsProvider` (`en`/`it`), `IconProvider`, media queries |
| `@acaprino/sigrid/primitives` | Atomic controls (`Button`, `Input`, `Select`, `Dialog`, `Sheet`, `Icon`) and layout parts (`Column`, `Cluster`, `Split`, `Grid`, `Page`, `Text`, `Heading`) |
| `@acaprino/sigrid/components` | Composed controls (`FormField`, `FieldGroup`, `ItemList`, `ItemRow`, `DateField`, `Empty`, `Toasts`, `PreviewCard`, `ResponseStream`) |
| `@acaprino/sigrid/layout` | `AppShell` (lined or `frame="sheet"`), `Panel`, `Sidebar`, `TitleBar`, `BottomTabs`, `PageHead`, `ReadingLayout` |
| `@acaprino/sigrid/assemblies` | `CommandsProvider`, `CommandPalette`, `KeyHints`, `AudioPlayer`, `Transcript`, `Dictation`, `Schedule`, `Heatmap`, `LookSettings`, `SoundSettings` |
| Feature entries | `/table`, `/virtual`, `/reorder`, `/widget-grid`, `/avatar-picker`, `/rich-text`, `/graph` (+ `graph.css`), `/terminal`, `/dock`, `/code`, `/chart` |
| Host & audit entries | `@acaprino/sigrid/tauri` (Tauri 2 wiring), `@acaprino/sigrid/page-audit` (`auditPage` for Playwright) |
| Icon packs (`IconProvider`) | Default `DREAMDIVER_ICONS` (`/icons-dreamdiver`), plus Sigrid originals (`/icons-neotokyo`, `/icons-xiox`) and shadcn-aligned packs (`/icons-lucide`, `/icons-tabler`, `/icons-phosphor`, `/icons-hugeicons`, `/icons-remix`) |

</details>

## Run the showcase

Explore live components, the **Icons** navigator (all 8 packs), the **For agents** copy-paste workbench, and interactive app prototypes (Daylist, Mailroom, Leaf Notes, Runbench, Disk Sweep, Field Studio, Pocket Ledger):

```bash
git clone https://github.com/acaprino/sigrid.git
cd sigrid
npm ci
npm run showcase
```

- Open `http://127.0.0.1:5180` for the component catalogue, prototypes, and agent guide.
- Open `http://127.0.0.1:5180/builder.html` to assemble screens visually in `AppShell` and export a clean React project wired for `sigrid-check` and `sigrid-look`.

## Documentation

| I want to… | Read |
| --- | --- |
| Guide a coding agent | [AGENTS.md](AGENTS.md) · [llms.txt](llms.txt) · [Agent plugin](plugins/sigrid/README.md) |
| Build desktop or phone screens | [Layout patterns](docs/patterns.md) · [Mobile layouts](docs/mobile.md) |
| Configure themes, entries, or releases | [Technical reference](docs/reference.md) · [Component catalogue](agents/catalog.json) |
| Follow or audit design rules | [Design specification](DESIGN.md) · [Design laws](docs/design-laws.md) |
| Choose or extend icon packs | [Icon packs specification](docs/icons/README.md) |
| Start from working apps | [Starter project](agents/starter) · [Example apps](agents/examples) |

## Contributing

Use [GitHub Issues](https://github.com/acaprino/sigrid/issues) to report bugs or propose a missing generic component or icon. Open pull requests against `develop` (merging `develop` into `main` automatically tags and publishes a new GitHub Release). See the [build and test commands](docs/reference.md#build-and-test) and [maintainer guides](maintainers/README.md).

## Licence

[MIT](LICENSE). See the [component provenance register](docs/component-provenance.md) and [third-party notices](THIRD_PARTY.md) for design influences, adaptations, and pinned dependencies.
