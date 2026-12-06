<p align="center">
  <img src="https://raw.githubusercontent.com/acaprino/sigrid/main/showcase/favicon.svg" width="56" height="56" alt="">
</p>

<h1 align="center">Sigrid UI</h1>

<p align="center"><strong>Build calm React interfaces for browser and Tauri apps.</strong></p>

<p align="center">
  <a href="https://github.com/acaprino/sigrid/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/acaprino/sigrid/ci.yml?branch=main&amp;style=flat-square&amp;label=CI"></a>
  <a href="https://github.com/acaprino/sigrid/actions/workflows/release.yml"><img alt="Release workflow status" src="https://img.shields.io/github/actions/workflow/status/acaprino/sigrid/release.yml?branch=main&amp;style=flat-square&amp;label=Release%20workflow"></a>
  <a href="https://github.com/acaprino/sigrid/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/acaprino/sigrid?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/github/license/acaprino/sigrid?style=flat-square"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#run-the-showcase">Showcase</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="https://github.com/acaprino/sigrid/issues/new">Report a bug</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/daylist-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/images/daylist-light.png">
  <img src="docs/images/daylist-light.png" alt="Daylist, a Sigrid example app, shows one task to complete now and a short list of other tasks due.">
</picture>

## What you can build

- **Focused screens.** The ADHD-first design uses neutral surfaces, a clear primary action, and controls that stay in familiar places.
- **Responsive app frames.** Compose a workspace with `AppShell`, navigation, panels, and mobile layouts. Add window controls and native dialogs through the Tauri 2 adapter.
- **A consistent look.** Generate light and dark themes from one accent. Share typography, density, and icons across screens, with opt-in motion and sound.
- **English and Italian.** Every word a component says by itself comes in both. An app chooses its language with `WordsProvider` and translates nothing of the toolkit; a new language is added to Sigrid, for every app.
- **Shared interactions.** Define an action once for buttons, keyboard shortcuts, the command palette, and Undo. Compose primitives and components into forms, tables, conversations, and other assemblies.

## Quick start

Use Node.js 22.13+ (22.x) or Node.js 24 with npm. The starter includes React 19, Vite, Tailwind CSS 4,
and Sigrid's theme and command wiring.

```bash
npx --yes --package https://github.com/acaprino/sigrid/releases/download/v0.0.18/acaprino-sigrid-0.0.18.tgz sigrid-new my-app
cd my-app
npm install
npm run dev
```

Open `http://localhost:5173`. Select **Done** to complete the first step, then press **Z** to restore it.
Edit `src/look.ts` to change the accent. The generated `src/App.tsx` contains the starter screen and app frame.

Render this component inside a Sigrid screen to try a primitive. Its label changes to **Ready** after you press it.

```tsx
import { useState } from 'react'
import { Button } from '@acaprino/sigrid/primitives'

export function ReadyButton() {
  const [ready, setReady] = useState(false)
  return <Button onAction={() => setReady(true)}>{ready ? 'Ready' : 'Mark ready'}</Button>
}
```

<details>
<summary><strong>Add Sigrid to an existing React app</strong></summary>

Install `@acaprino/sigrid` from its GitHub Release tarball into a React 19 project.

```bash
npm install https://github.com/acaprino/sigrid/releases/download/v0.0.18/acaprino-sigrid-0.0.18.tgz
```

For Tailwind CSS 4, use the [starter stylesheet](agents/starter/src/app.css) as your reference.
See the [setup guide](docs/reference.md#use-it) for theme initialization and local checkout dependencies,
and [release verification](docs/reference.md#use-a-release) for checksums.

</details>

## Run the showcase

```bash
git clone https://github.com/acaprino/sigrid.git
cd sigrid
npm ci
npm run showcase
```

Open `http://127.0.0.1:5180` to explore live component demos and example apps, including Daylist, Mailroom,
and Pocket Ledger. Use `/builder.html` to lay out screens and export a React project.

## Documentation

| I want to… | Read |
| --- | --- |
| Build a screen | [Layout patterns](docs/patterns.md) · [Mobile layouts](docs/mobile.md) |
| Set up the package or look up an API | [Technical reference](docs/reference.md) · [Component catalogue](agents/catalog.json) |
| Follow Sigrid's design rules | [Design specification](DESIGN.md) · [Design laws](docs/design-laws.md) |
| Start from a working screen | [Starter project](agents/starter) · [Example apps](agents/examples) |

### For coding agents

Start with [AGENTS.md](AGENTS.md). Use `npx --no sigrid-catalog Button` in an app to look up an import and its props.
The starter configures `npm run check` for source rules and `npm run look` for browser-rendered screens.

## Contributing

Use [GitHub Issues](https://github.com/acaprino/sigrid/issues) to report bugs or discuss changes.
Open pull requests against `develop`. See the [build and test commands](docs/reference.md#build-and-test)
and [maintainer guides](maintainers/README.md).

## Licence

[MIT](LICENSE). See the [component provenance register](docs/component-provenance.md)
and [third-party notices](THIRD_PARTY.md) for design influences, adaptations, and dependencies.
