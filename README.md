<p align="center">
  <img src="showcase/favicon.svg" width="88" height="88" alt="">
</p>

<h1 align="center">Sigrid UI</h1>

<p align="center"><strong>Build crisp, native-like, ADHD-first React GUIs with a shared design system.</strong></p>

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
  <a href="#technologies-and-design-influences">Technologies</a> ·
  <a href="#documentation">Docs</a> ·
  <a href="https://github.com/acaprino/sigrid/issues/new">Report a bug</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-canvas-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-canvas-light.png">
  <img src="docs/images/showcase-canvas-light.png" alt="Sigrid Canvas comparing Today, Board and Settings in the Tasks example.">
</picture>

<sub>Tasks in Sigrid Canvas. Compare existing screens and pin comments on them for an agent.</sub>

Sigrid provides React 19 components, a responsive app frame, and tools that check how screens are built and rendered. Its design rules keep navigation predictable and limit each region to one solid primary action.

- **[Choose a part by its job](AGENTS.md#choose-a-part-by-its-job).** Start with a single control such as `Textarea`, a component such as `PromptInput` or a complete assembly such as `Chat`. Layouts provide the app frame and navigation.
- **Theme from one brand colour.** Generate light and dark palettes with contrast checks. Choose an icon pack, motion, and interaction sounds, and use built-in English or Italian labels.
- **[Quick launch](docs/patterns.md#paired-choices-and-quick-launch).** Try `ActionKeys`, `ActionMatrix` and the `ActionLauncher` assembly. Recall a preset and check its target before running a command in showcase scenario `case-121`.
- **Share actions across inputs.** `useCommand` connects buttons, shortcuts, and the palette. Reversible actions can also offer undo through notices and the keyboard.
- **Native-first GUI rendering on desktop and mobile.** Defaults to OS-hinted system typography (`Segoe UI Variable`, `SF Pro`, native UI sans) with zero negative UI tracking, icon sets shown as their authors drew them at full contrast, and crisp 96 DPI pane separation. `AppShell` adapts to phone layouts, and `@acaprino/sigrid/tauri` adds native window controls, menus, dialogs and back navigation.
- **Give coding agents the exact APIs.** The installed release includes a component catalogue, a starter, and design checks alongside the components.

## Quick start

Use Node.js 24 and npm. The starter includes React 19, Vite, Tailwind CSS 4 and the theme and command
providers. Choose a new or empty destination. These Bash commands stop on the first failure.

### From a release

Copy the `acaprino-sigrid-<version>.tgz` URL from the [release you want](https://github.com/acaprino/sigrid/releases)
and set `TARBALL` to that URL. Use that release's installed instructions and catalogue.

```bash
npm exec --yes --package="${TARBALL:?Set TARBALL to the Sigrid release URL}" -- sigrid-new my-app --name "My app" --color '#00857a' &&
  cd ./my-app && npm install && npm run dev
```

### From this checkout

To use the changes in this branch before publication, run from the Sigrid repository root. This packs
the local build so the generated app and its tools come from the same sources. Keep the resulting
`.tgz` beside the new app for future installs.

```bash
npm ci && npm run build &&
  archive=$(npm pack --silent --pack-destination ..) &&
  node bin/sigrid-new.mjs ../my-app --name "My app" --toolkit "file:../$archive" &&
  cd ../my-app && npm install && npm run dev
```

Open [localhost:5173](http://localhost:5173). Select **Done** to complete a step, press **Z** to undo it, or use **Ctrl+K** to open the command palette. Edit `src/look.ts` to change the theme.

<details>
<summary><strong>Add Sigrid to an existing React 19 app</strong></summary>

```bash
npm install "${TARBALL:?Set TARBALL to the Sigrid release URL}"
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

The starter includes `AGENTS.md` and `CLAUDE.md`. In an existing app,
point the agent to `node_modules/@acaprino/sigrid/AGENTS.md`. In a workspace, run
`node -p "require.resolve('@acaprino/sigrid/package.json')"` to locate the installed copy.

Search the showcase with Ctrl+K (Cmd+K on Mac) by pattern, UX flow or app name.
In **UX flow gallery**, browse 100 studies under **Flows** or try 120 interactive examples
under **Scenarios**. Search for `case-013` to pause a setup and resume it after a reload.
In an app workspace, use the [same examples and related demos](docs/patterns.md#finding-a-pattern)
to find a starting point, then look up its imports and icons.

```bash
npm exec --no -- sigrid-catalog Button useCommand ToastItem
npm exec --no -- sigrid-catalog Diagram diagramPlugin validateDiagram
npm exec --no -- sigrid-catalog --search "Spotify coda"
npm exec --no -- sigrid-catalog --search "Stripe pagamento fallito" --json
npm exec --no -- sigrid-catalog --search-icons "scontrino"
```

Use [the verification guide](docs/checks.md) for build, audit and browser commands.
[Release differences](docs/checks.md#release-differences) cover the older v0.0.34 catalogue and report.

The optional [agent plugin](https://github.com/acaprino/sigrid/tree/main/plugins/sigrid) includes skills for creating, building, theming, wrapping in Tauri, reviewing and auditing apps.
This checkout also includes [`sigrid-canvas`](docs/design-canvas.md#agent-handoff) for design handoffs. The package includes the [agent instructions](AGENTS.md)
and [example index](llms.txt) independently of the plugin.

## Document a checkout

Open **Assemblies → Diagram** in the showcase. Start with **C4 · Context** to see who charges the
customer. Step into **C4 · Container** to find the database, then choose **Sequence** to see when the
customer gets confirmation. **Use this example** gives you the Markdown, a React component and a prompt
for Codex. The diagram and the copied code use the same model.

See the [guide](docs/diagrams.md) and [21 worked examples](agents/diagrams.md). The set covers 14 UML
notations, four C4 levels, a DAG, a data flow diagram and a generic graph.

## Run the showcase

```bash
git clone https://github.com/acaprino/sigrid.git &&
  cd ./sigrid && npm ci && npm run showcase
```

Open the [component showcase](http://127.0.0.1:5180) to explore components, themes, icons and prototypes.
[Sigrid Canvas](http://127.0.0.1:5180/canvas.html) compares screens of the [React examples](showcase/written/), the test and theme apps
and the UX flows. Choose **Interact** to try a screen, or duplicate its frame to check another width, theme or scheme.
Choose **Comment** to pin a note on an element, or **Inspect** to copy its description for an agent.
The [canvas guide](docs/design-canvas.md) covers gestures and keys, pinned comments, Antidraw layouts and the local MCP server, which lets an agent read the open comments and answer them.
Read [what the file reveals](docs/design-canvas.md#what-the-file-reveals) before sharing a selection.
[For agents → Canvas](http://127.0.0.1:5180/?view=agents#agents-canvas) has a prompt for reviewing a selection.

[Open ArtCraftDocument](http://127.0.0.1:5180/?view=assemblies#artcraft-document) to try a local PDF or
Office file in preview, manual editing and live agent mode. The showcase installs the pinned runtimes
on first use (about 430 MB on disk, Node 22+, tar and unzip). Apps can install only the preview engines.
See [setup and tool calls](docs/reference.md#artcraft-documents).

[Compare row actions and summaries](http://127.0.0.1:5180/?view=components#adaptive-details) on one editable report.
Try Base, Ashfall and Meridian, then keep both elements visible with a local override.
See [theme defaults](docs/reference.md#row-actions-and-summaries) for the corresponding props.

Open [Atlante](http://127.0.0.1:5180/atlante.html) to try the **Meridian** theme in a full-window workspace.
Move the pin, choose a grid size and start a scan on an illustrated map of Barcelona with simulated businesses.
Use the button beside the app name to collapse the sidebar to icons. The button below the grid control shows or
hides the report. The full-window app remembers both choices. Try the phone layout, reopen a scan from the
session history or download its CSV.
The [Meridian theme page](http://127.0.0.1:5180/?view=theme-meridian) also lets you compare palettes and frames.

The [Brera theme page](http://127.0.0.1:5180/?view=theme-brera) shows a boardroom report console. Open any theme with any test app in a full window from the [theme bench](http://127.0.0.1:5180/theme-bench.html?theme=brera&app=brera).

[Andante](http://127.0.0.1:5180/?view=theme-andante) gives daily work a steady rhythm with fine dividers, round checkboxes and familiar system type.
Its [Ritmo planner](http://127.0.0.1:5180/theme-bench.html?theme=andante) lets you add a task, filter by project
and undo completion. The example resets when you reload it.

[Velina](http://127.0.0.1:5180/?view=theme-velina) pairs hinted IBM Plex Sans body and IBM Plex Mono figures with light Instrument Sans titles on warm paper.
Open [Distinta](http://127.0.0.1:5180/theme-bench.html?theme=velina) to record a sample payment, see the balance change and undo it.

[Lume](http://127.0.0.1:5180/?view=theme-lume) uses system type, large controls and grouped surfaces inspired by iOS.
Try [Faro in dark mode](http://127.0.0.1:5180/theme-bench.html?theme=lume&device=phone&scheme=dark). Adjust a room’s brightness,
then open **Spegnimento** and **Ripeti** to see a menu above the time picker. The demo keeps changes in memory and controls no devices.

[Office Pro](http://127.0.0.1:5180/?view=theme-office-pro) uses compact Inter text, fine dividers and one indigo action.
In [Relay](http://127.0.0.1:5180/theme-bench.html?theme=office-pro&app=office-pro&device=desktop), open a request,
edit a binding key and press Ctrl+Enter to inspect local samples. Change the theme with the request open.
The [Workbench frame](docs/patterns.md#workbench) keeps the collection, document tabs and results in place.

Try [Compose a frame](http://127.0.0.1:5180/?view=layouts#compose) to compare a sidebar, a dock, a section strip and a compact place switcher.

## Technologies and design influences

| Project | Integration | Role in Sigrid |
| --- | --- | --- |
| [React 19](#quick-start) | Peer dependency | The host app renders Sigrid components with its own React installation. |
| [Ark UI](docs/component-provenance.md#headless-control-implementation) | Runtime dependency | Handles control state, keyboard interaction and accessibility while Sigrid supplies the styles. |
| [Tailwind CSS 4](agents/starter/src/app.css) | Build tool | Generates CSS from utility classes and Sigrid theme tokens. |
| [Motion](docs/motion.md) | Runtime dependency | Animates components when enabled, respecting the system’s reduced motion setting. |
| [React Flow](docs/design-canvas.md) | Runtime dependency | Handles panning, zooming, moving and resizing frames in Sigrid Canvas. |
| [Antidraw](docs/component-provenance.md#sigrid-canvas) | Adapted code | Sigrid Canvas adapts its canvas, frame editing, element inspector and pinned comments from Antidraw’s [MIT](THIRD_PARTY.md#antidraw) code. It can also [import frame positions and sizes](docs/design-canvas.md#import-antidraw-positions-and-sizes) from Antidraw’s `canvas.json` v1. |
| [Thesys OpenUI](https://github.com/thesysdev/openui) | Design reference | Inspired Sigrid’s `sigrid-ui` language for generative UI. [`GenerativeSurface`](docs/ai-documents.md#stream-interactive-interfaces-acaprinosigridgenerative) renders Sigrid components as a model streams its response. |
| [Streamdown](https://github.com/vercel/streamdown) | Markdown reader architecture | The design pairs a lazily loaded engine based on Streamdown’s [Apache-2.0](https://github.com/vercel/streamdown/blob/main/LICENSE) code with Sigrid’s own code blocks, link handling and Mermaid diagrams. |
| [Zero Slop Design](THIRD_PARTY.md#zero-slop-design) | Bundled tool | Checks [`DESIGN.md`](DESIGN.md) and flags code that violates its design rules. |

## Architecture diagrams for coding agents

Use the optional `sigrid-diagrams` skill to trace the implementation of a feature across a repository.
Ask for “the four C4 levels with source references, then the sequence of calls for one request.”
See [the worked example](docs/diagrams.md#trace-a-repository) or **For agents → Reference** in the showcase.

## Documentation

| Task | Guide |
| --- | --- |
| Apply R1–R15 across apps, agents and generated UI | [How to apply the rules](DESIGN.md#how-to-apply-the-rules) · [Typographic roles](docs/reference.md#typographic-roles-and-type-scales) |
| Document an architecture, interaction or pipeline | [Diagram guide](docs/diagrams.md) · [21 examples](agents/diagrams.md) |
| Look up a component, prop, or import | [Component catalogue](agents/catalog.json) · [Examples](agents/examples) |
| Compose desktop and mobile layouts | [Layout patterns](docs/patterns.md) · [Mobile layouts](docs/mobile.md) |
| Choose optional details, summaries and row actions | [Component examples](docs/patterns.md#summaries-and-secondary-actions) · [Theme defaults and overrides](docs/reference.md#row-actions-and-summaries) |
| Build AI tools and review documents | [Prompts, citations and document review](docs/ai-documents.md) · [Document desk example](agents/examples/document-desk.tsx) |
| Configure the theme, motion, sound, or icons | [Technical reference](docs/reference.md) · [Motion presets](docs/motion.md#choosing-motion) · [Icon packs](docs/icons/README.md) |
| Implement actions, Undo and accessible interactions | [Screen rules](docs/screen-rules.md) · [Motion](docs/motion.md) |
| Review interface decisions | [Design specification](DESIGN.md) · [Design laws](docs/design-laws.md) |

## Contributing

Report bugs or request reusable parts in [GitHub Issues](https://github.com/acaprino/sigrid/issues). Open pull requests against `develop` and follow the [maintainer guides](maintainers/README.md).

## License

[MIT](LICENSE). See the [component provenance register](docs/component-provenance.md) and [third-party notices](THIRD_PARTY.md) for credits and upstream licenses.

The [cross-application harness tests](https://github.com/acaprino/mukade/blob/develop/docs/verification/harness-support.md) record the most recent verified version of each CLI, including plugin installation, removal and process shutdown.
