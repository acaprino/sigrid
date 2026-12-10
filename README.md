<p align="center">
  <img src="showcase/favicon.svg" width="88" height="88" alt="">
</p>

<h1 align="center">Sigrid UI</h1>

<p align="center"><strong>Build calm, ADHD-first React interfaces with a shared design system.</strong></p>

<p align="center">
  <a href="https://github.com/acaprino/sigrid/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/acaprino/sigrid?sort=date&amp;style=flat-square"></a>
  <a href="https://github.com/acaprino/sigrid/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/acaprino/sigrid/ci.yml?branch=develop&amp;style=flat-square&amp;label=CI"></a>
  <a href="https://github.com/acaprino/sigrid/actions/workflows/release.yml"><img alt="Release build" src="https://img.shields.io/github/actions/workflow/status/acaprino/sigrid/release.yml?branch=main&amp;style=flat-square&amp;label=release%20build"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/acaprino/sigrid?style=flat-square"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#run-the-showcase">Showcase</a> ·
  <a href="#use-with-a-coding-agent">Coding agents</a> ·
  <a href="#documentation">Docs</a> ·
  <a href="https://github.com/acaprino/sigrid/issues/new">Report a bug</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-builder-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-builder-light.png">
  <img src="docs/images/showcase-builder-light.png" alt="Sigrid's visual editor showing the Aurora Studio task list between the component palette and appearance settings.">
</picture>

<sub>Aurora Studio, a fictional observatory dashboard assembled in Sigrid's editor.</sub>

Sigrid provides React 19 components, a responsive app frame, and tools that check how screens are built and rendered. Its design rules keep navigation predictable and limit each region to one solid primary action.

- **Compose a screen from small controls to complete workflows.** Use forms, lists, and responsive navigation alongside assemblies such as command palettes, transcripts, and schedules.
- **Theme from one brand colour.** Generate light and dark palettes with contrast checks. Choose an icon pack, motion, and interaction sounds, and use built-in English or Italian labels.
- **Share actions across inputs.** `useCommand` connects buttons, shortcuts, and the palette. Reversible actions can also offer undo through notices and the keyboard.
- **Use the same parts on the web and in Tauri 2.** `AppShell` adapts to phone layouts. The optional host adapter adds native window controls, dialogs, and back navigation.
- **Give coding agents the exact APIs.** The installed release includes a component catalogue, a starter, and design checks alongside the components.

## Quick start

Use Node.js 24 with npm. The starter includes React 19, Vite, Tailwind CSS 4, and the theme and command providers.

```bash
npx --yes --package https://github.com/acaprino/sigrid/releases/download/v0.0.30/acaprino-sigrid-0.0.30.tgz sigrid-new my-app --name "My app" --color '#00857a'
cd my-app
npm install
npm run dev
```

Open [localhost:5173](http://localhost:5173). Select **Done** to complete a step, press **Z** to undo it, or use **Ctrl+K** to open the command palette. Edit `src/look.ts` to change the theme.

<details>
<summary><strong>Add Sigrid to an existing React 19 app</strong></summary>

```bash
npm install https://github.com/acaprino/sigrid/releases/download/v0.0.30/acaprino-sigrid-0.0.30.tgz
```

Add the stylesheet and Tailwind source configuration from the starter, then put this component in a themed screen.

```tsx
import { Button } from '@acaprino/sigrid/primitives'

export function ReadyButton({ onReady }: { onReady: () => void }) {
  return <Button onAction={onReady} confirmText="Done">Mark ready</Button>
}
```

[Starter stylesheet](agents/starter/src/app.css) · [Theme initialization](docs/reference.md#use-it) · [Release verification](docs/reference.md#use-a-release)

</details>

## Use with a coding agent

The starter already points agents to the installed package's `AGENTS.md`. In an existing app, point your agent to `node_modules/@acaprino/sigrid/AGENTS.md` before UI work. It describes the design rules and the commands available in that release. For host-specific installation, see the [agent plugin guide](plugins/sigrid/README.md).

```bash
npx --no sigrid-catalog Button
npx --no sigrid-check
npx --no sigrid-look http://localhost:5173/
```

`sigrid-check` inspects source. `sigrid-look` uses an available browser to measure rendered pages, including contrast, spacing, touch targets, and overflow. `sigrid-audit` combines source, theme, and browser checks. Run the browser checks with the app running. [Tooling reference](AGENTS.md)

## Run the showcase

```bash
git clone https://github.com/acaprino/sigrid.git
cd sigrid
npm ci
npm run showcase
```

Open the [component showcase](http://127.0.0.1:5180) to explore components, themes, icons, and interactive prototypes. Open the [visual editor](http://127.0.0.1:5180/builder.html) to compose a screen and export a React project.

## Documentation

| Task | Guide |
| --- | --- |
| Look up a component, prop, or import | [Component catalogue](agents/catalog.json) · [Examples](agents/examples) |
| Compose desktop and mobile layouts | [Layout patterns](docs/patterns.md) · [Mobile layouts](docs/mobile.md) |
| Configure the theme, motion, sound, or icons | [Technical reference](docs/reference.md) · [Icon packs](docs/icons/README.md) |
| Review interface decisions | [Design specification](DESIGN.md) · [Design laws](docs/design-laws.md) |

## Contributing

Report bugs or request reusable parts in [GitHub Issues](https://github.com/acaprino/sigrid/issues). Open pull requests against `develop` and follow the [maintainer guides](maintainers/README.md).

## License

[MIT](LICENSE). See the [component provenance register](docs/component-provenance.md) and [third-party notices](THIRD_PARTY.md) for credits and upstream licenses.

The [cross-application harness tests](https://github.com/acaprino/mukade/blob/develop/docs/verification/harness-support.md) record the most recent verified version of each CLI, including plugin installation, removal and process shutdown.
