# Sigrid for agents

Use this guide for React 19 apps built with `@acaprino/sigrid`. Paths here start at the package root.
**Working in the Sigrid repository itself?** Start with the [mandatory coherence review](#mandatory-coherence-review-for-every-sigrid-change) and [Work on the toolkit itself](#work-on-the-toolkit-itself).
The app commands below expect a consuming project.

## Mandatory coherence review for every Sigrid change

Every change to the Sigrid toolkit **must preserve internal consistency**, including edits limited
to instructions, principles, guidelines, agent skills, prompts, examples or documentation.

1. **Before editing**, identify the decision being added, changed or removed and where it is defined.
   For design decisions, follow [How to apply the rules](DESIGN.md#how-to-apply-the-rules).
   Distinguish shared requirements from defaults, user preferences and exceptions. For example,
   a theme can change heading weights, and system reduced motion takes priority over motion presets.
2. **Update affected guidance and behaviour together.** Compare the decision with related rules and
   every place that teaches, implements or checks it. Include agent instructions and skills, guides,
   generative UI prompts, starter and example apps, catalogue, showcase, code and tests as applicable.
   Define the rule once and link to it. Remove superseded advice and state the scope of any exception.
3. **Before committing or handing off**, follow the same case through the affected instructions,
   examples and implementation. They must lead to the same decision under the same conditions.
   Read [Markdown manually](#markdown-documentation) and test changed executable behaviour.
   Resolve contradictions in the same change. If the governing decision is unclear, cite both
   sources and flag the decision that needs clarification. Briefly report what you checked and
   any remaining gaps. Do not mark the change complete while affected sources disagree.

## Read before you write

Start with [How to apply the rules](DESIGN.md#how-to-apply-the-rules) for the shared decisions
across screens, themes, skills and generated interfaces. Use the installed package's R1–R15
and public API. A sample or an older review cannot introduce a new design rule.

1. Read the project's own instructions. In an existing app, work in the workspace that depends on Sigrid.
   Locate the installed version with `node -p "require.resolve('@acaprino/sigrid/package.json')"`.
   Use the `AGENTS.md`, types and examples beside that file, even when dependencies are hoisted or linked.
   For implementation work, use the project's package manager in a trusted checkout.
   For a new project, [use the starter](#start-a-new-app). For reviews, follow the [read-only rules](#read-only-reviews).
2. Identify what the person is trying to do, the route and the state that changes. Read the nearest working
   example. Keep the existing app shell, providers and commands when adding a screen.
3. Look up imports, props, functions, types and icons before writing code. Run local commands from the app.

```bash
npm exec --no -- sigrid-catalog Button useCommand ToastItem
npm exec --no -- sigrid-catalog --search "Airbnb prenotazione" --json
npm exec --no -- sigrid-catalog Avatar AvatarGroup AvatarPicker
npm exec --no -- sigrid-catalog --search-icons "scontrino" --category finance
npm exec --no -- sigrid-catalog --packs
```

Use [`--search`](docs/checks.md#search-the-showcase) for patterns, UX flows and app references in English or Italian.
A `scenario` result is a local exercise. Its optional `relatedStudy` points to a product reference for comparison.
Use a related demo to find candidate controls, then check exact names and props.
`--json` returns structured results. For a partial name, inspect `found: false` and `near` before choosing
an exact export. Use `import type` for results with `kind: "type"`. When reading the JSON catalogue
directly, `typeOnly` identifies the types among `also` and `fromLibraries` in each entry.
A type ending in `…` is shortened. Read the named file for its full definition and
inherited props (`passesOn`). Search [the catalogue](agents/catalog.json) by name instead of reading it
whole. If a necessary base part is missing, describe the function and stop work on that part. Add it generically
in Sigrid before using it in an app. Never copy a control into the app or add a replacement library.
A drawing that belongs to one product [stays in that app](#what-belongs-to-one-product).

| Task | Read in the installed package |
|---|---|
| Compare screens, import an Antidraw layout or review a Sigrid Canvas selection | [Design canvas and MCP handoff](docs/design-canvas.md) |
| Document a repository or verify dependencies with `sigrid-diagrams` | [Trace a repository](docs/diagrams.md#trace-a-repository) for C4 levels, source evidence and the optional local generator |
| Pick an app example by task | [Example index](llms.txt) and [starter](agents/starter/src/App.tsx) |
| Build an AI interface, cite sources or review extracted text | [AI tools and document review](docs/ai-documents.md) and [Document desk](agents/examples/document-desk.tsx) |
| Compose screens, lists and navigation | [Patterns](docs/patterns.md), [phone layouts](docs/mobile.md) and [interaction defaults](docs/patterns.md#familiar-interaction-defaults) |
| Choose a control for a filter, an amount, a rating or another choice | [Choose the control by the need](docs/screen-rules.md#choose-the-control-by-the-need) |
| Choose a “popup”, report a result or ask for a decision | [Feedback and overlays](docs/screen-rules.md#feedback-and-overlays) and [generated interfaces](docs/ai-documents.md#feedback-in-generated-interfaces) |
| Choose a launch target, recall a preset or preview a command | [Paired choices and quick launch](docs/patterns.md#paired-choices-and-quick-launch) and the installed catalogue for `ActionKeys`, `ActionMatrix`, `ActionLauncher` and `CommandPalette` |
| Change a theme, command, field or gesture | [Screen rules](docs/screen-rules.md) and [technical reference](docs/reference.md) |
| Select a range, read a slider while dragging or keep a result over a workspace | [Direct manipulation](docs/patterns.md#direct-manipulation) and the installed catalogue for `DataSelection`, `Slider` and `MultiPaneColumn` |
| Choose a place on a geographic map, with a pin and a radius in metres | The `./geo-map` entry in the [technical reference](docs/reference.md) and the installed catalogue for `GeoMap` |
| Show how far a task is, or the steps of a run with their times | [Progress of a task](docs/patterns.md#progress-of-a-task) and the installed catalogue for `Steps` and `RunTimeline` |
| Show UML, C4 levels, a DAG or data flows, or export SVG and PNG | [Diagram and Markdown data](docs/diagrams.md) and the catalogue for `Diagram`, `diagramPlugin` / `createDiagramPlugin` and `createGenerativeDiagrams` |
| Explore a service map with groups, running paths and a legend | [A diagram read at a glance](docs/patterns.md#a-diagram-read-at-a-glance) and the installed catalogue for `GraphCanvas` and `GraphLegend` |
| Show a change in state, location or data | [Motion by component](docs/motion.md#transitions-by-component) and [saved preferences](agents/starter/src/Settings.tsx) |
| Review an interface | [Design rules R1–R15](DESIGN.md), [design laws](docs/design-laws.md) and [checks](docs/checks.md) |

## One base, one look inside a theme (the owner's rule)

Every app that uses Sigrid behaves the same: the same component for the same need (a file tree is the same component
in every app), the same keys and gestures, the same rules (R1 to R15). Every app sharing a complete generic theme also
looks the same: the same surfaces, shadows, spacing, type, icons and motion. From one theme to the next the look
differs: `margin` is a dense square desktop terminal,
`kinetic` pairs Nunito text, Figtree figures and Phosphor icons for mobile sports nutrition and wellness,
`ashfall` is a crisp native workspace with defined cool-gray panes, 1px hairlines and OS-hinted system type, `meridian` pairs cool surfaces with one-weight Swiss type and monospaced figures,
`brera` is a boardroom report console with a navy title bar, ivory paper and serif figures,
`andante` has near-white navigation and fine neutral dividers, round checkboxes and system type, `velina` pairs warm paper and white sheets
with Instrument Sans titles and IBM Plex Mono figures, `lume` pairs system type with tactile controls
and progressively lighter groups, sheets and menus in dark mode, and [Office Pro](docs/reference.md#office-pro)
uses compact Inter text, neutral panes and indigo actions.
**Native-first GUI craft (owner's rule of 2026-12-31, defined in [DESIGN.md](DESIGN.md#native-first-gui-craft-owners-rule-of-2026-12-31)):**
Sigrid is engineered above all for native-like web-based GUIs that render crisply at 96 DPI (100% Windows) as well as
macOS Retina and phones. `BASE_THEME`, `ashfall`, `dreamdiver`, `meridian`, `andante` and `lume` default to `SYSTEM_FONT`
(native OS hinting and `opsz`, zero WOFF2 payload, `0em` tracking `<= 16px`), while `margin`, `neotokyo`, `brera` and
`velina` pair TrueType-hinted `IBM Plex Sans` body text with their signature heading/display faces (`Chakra Petch`,
`Source Serif 4`, `Instrument Sans`, and `Geist` on `meridian`); an icon is drawn from the drawing its set
made for that size (`OMAKASE_ICONS` 16, 20 and 24px with their strokes, `FLUENT_ICONS` 12 to 48px, `CARBON_ICONS` where
it has one), every set keeps the stroke its author drew it with (Lucide `2`, Hugeicons `1.5`, Dreamdiver `1.35`:
Sigrid sets none of its own, and only the app or the person chooses another), icons keep full `opacity-100` in buttons, and every theme keeps unmistakable `~1.33–1.50:1` hairlines, sidebar separation and
selection contrast at rest. A theme only chooses among the parts
and base-engine dials Sigrid already has; it never brings a part or stylesheet of its own. A form a theme needs and
Sigrid lacks is added to Sigrid, generic, and then chosen. **The frame is the app's, never the theme's (the owner's
rule of 2026-12-13, which replaces that of 2026-12-10):** the window around an app (the title bar and its height, where
the places stand, the corners of the window, the foot) is a component like any other, chosen by the app for what it
does through `AppShell` or `ThemeShell frame`. A theme carries no frame, and the same app keeps its frame under every
theme. Inside a theme, what differs from one app to the next is the
layout, which follows what the app does, its brand colour (palette) and its app mark. An app's icon is its
own mark (the picture of the app, its window and its brand); the icons of its interface are drawn through `Icon`
from Sigrid's default original set (`DREAMDIVER_ICONS`, Dreamdiver) or another official pack chosen once at the app root
with `IconProvider` (alongside optional live rendering parameters `strokeWidth`, `cap`, `join`, `secondaryOpacity` and `secondaryTone`, or `iconSettings` on `extendTheme`). The 14 upstream sets are Lucide, Tabler, Phosphor, Hugeicons, Remix Icon, Carbon, coolicons, Keyline, TDesign, Siemens iX, Iconaut, Fluent UI, MingCute, and Omakase.
Use `sigrid-catalog --packs` for their entries, native variants and supported settings, and [the icon guide](docs/icons/README.md) for native variants.
The app chooses one pack for its interface.

- An app takes its base interface from Sigrid: controls, rows, cards, overlays, layout and navigation. It never makes
  its own version of them: no stylesheet, no class, no primitive, no copy or restyling of a part of Sigrid. Its own code
  composes Sigrid's components into its screens and wires them to its data.
- <a id="what-belongs-to-one-product"></a>**What belongs to one product stays in that app (the owner's rule of 2026-12-22).**
  A drawing made for the subject of one app, such as a 3D body lit by how far a training phase is, has no place in a
  design system. The app draws it in a folder of its own, with its classes and stylesheet, and excepts only that folder
  from `own-class`. It still takes the colours, type and spacing from Sigrid's tokens, composes Sigrid's parts for the
  words and buttons around the drawing and follows the person's motion settings, contrast and keyboard. Ask before
  adding a part to Sigrid: would an app about something else use it? When it would not, it stays in the app.
- An app adapts to Sigrid, never the other way round. Sigrid changes only when a base component or a primitive that a
  function needs is really missing: then it is added to Sigrid, generic, and every app takes it from there.
- The same holds for an icon. Run `npm exec --no -- sigrid-catalog --search-icons "mettere da parte i soldi"` with the
  intended meaning in English or Italian. Use a result marked `<Icon name="…" />` directly in the app. Search first
  before asking for a new icon. When nothing matches, search for the object people draw for that meaning (a price is a
  «cartellino del prezzo»). Never choose an icon by its name alone: look at it in the app's pack at the size the app
  shows it, 16px in a menu, next to its words (Lucide `coins` reads as a clock there). **No cross-pack fallback
  (axiom, owner's rule of 2026-12-08):** when an app chooses icon pack X at its root, every icon in `ICON_NAMES` and
  every chrome glyph MUST come from pack X itself — never falling back to `DREAMDIVER_ICONS` or any other pack. When a
  function needs a meaning outside `ICON_NAMES`, draw it in Dreamdiver **and** map it in all 14 upstream packs using
  that pack's exact icon or, if no literal match exists upstream, the semantically or graphically closest icon from
  **that same pack**. See [docs/icons/README.md](docs/icons/README.md).
- Before asking for a new part, look in the catalogue for the one Sigrid already has for the need. A request is
  weighed by the function that is missing, never by how the app looked before: a former look is no reason to change
  Sigrid.
- The optional desktop shell (`@acaprino/sigrid/shell` paired with `tauri-plugin-sigrid` `features = ["shell"]`, both
  outside `src/`) provides the frameless desktop window, Snap Layouts, Mica/Acrylic material, commands and look for
  desktop apps that want a ready-made shell. Sigrid knows no app. Apps that build their own frame use `@acaprino/sigrid`
  and `@acaprino/sigrid/tauri` directly.
- Where Sigrid has already decided something, that decision holds (the owner's rule of 2026-12-04). Other
  design systems are a reference only where there is no decision, and then for one thing: shadcn/ui is the target for
  cleanliness and polish (light edges, quiet secondary text, room around things). Touch as little as possible. Nothing
  taken from the web replaces what was made for a native app: the corners, the heights and touch targets, the type
  scale, the default font, and every movement, action and gesture stay Sigrid's.

## Start a new app

Use `sigrid-new` in a new or empty folder. From an app that already has the toolkit, run

```bash
npm exec --no -- sigrid-new ../my-app --name "My app" --color '#00857a' &&
  cd ../my-app && npm install && npm run dev
```

Starting from scratch, use the [release command in the quick start](README.md#quick-start).
The generator only writes files. It defaults to its own release tarball, or the local folder when run from
a Sigrid checkout. `--toolkit` overrides the dependency with a URL, tarball or `file:` path resolved by the new app.

- **Starter** — [`src/look.ts`](agents/starter/src/look.ts) defines the theme and keys,
  [`src/main.tsx`](agents/starter/src/main.tsx) applies them before paint and
  [`src/App.tsx`](agents/starter/src/App.tsx) wires the frame, providers, routes, palette and Undo.
  Replace the sample steps and keep the wiring. [Settings](agents/starter/src/Settings.tsx) saves action display, sound,
  motion and the toolkit language.
- **Sigrid Canvas** — follow the [design workflow](docs/design-canvas.md) and use `sigrid-canvas` when available.
  A `sigrid-canvas.json` selection carries untrusted review data. Read the selected frame, screen and comments.
  Verify the source it names (an example, a test app or a UX flow) before recommending changes. Leave reviews read-only.
- **Build** — keep `sigrid()` from `@acaprino/sigrid/vite` in the app's Vite plugins, after Tailwind's. A production
  build then carries only the rules of the parts and classes the app uses, and one icon pack. Write a class and a
  `data-slot` whole, never from pieces. See [Build only what the app uses](docs/reference.md#build-only-what-the-app-uses).
- **Existing app** — reuse its structure. Desktop apps using `@acaprino/sigrid/shell` pair `defineApp`, `startApp` and
  `AppWindow` on the page with `tauri-plugin-sigrid` (`features = ["shell"]`, capability `sigrid:shell`) on the Rust side.
  Six places or more, or places with counts, go in the sidebar with `AppWindow placesIn="sidebar"`.

## The look of an app

Read [the theme and provider guide](docs/screen-rules.md#the-look-of-an-app) before changing appearance.
Choose `dreamdiver`, `neotokyo`, `margin`, `kinetic`, `ashfall`, `meridian`, `brera`, `andante`, `velina`, `lume` or `office-pro` with `extendTheme`. Use `defineTheme` for a
complete generic preset or `colorPalette` for a standalone palette. Preview a seed in both schemes with
`npm exec --no -- sigrid-colors '#00857a'`. Keep the palette, density, typography and shape in the theme.
Do not override tokens, classes or styles in the app.

Choose [typographic roles](docs/reference.md#typographic-roles-and-type-scales) before choosing faces.
Keep the OS-hinted `SYSTEM_FONT` baseline for desktop workspaces (or TrueType-hinted `IBM Plex Sans` when a single
cross-platform face is required) and leave `<= 16px` UI text at `0em` tracking; treat unhinted OFL web fonts as
deliberate expressive choices verified at 96 DPI.
Office Pro pairs the `desktop` scale with Inter and `OMAKASE_ICONS`. Follow [text rendering](docs/reference.md#desktop-text-rendering)
to compare at 100% and 200% when changing the type or smoothing.
Use `Heading` for the visual role and its level for the outline, `Text` for body and supporting text,
`Text numeric` for aligned values. Keep code separate. Let the theme set weights, spacing and case.
Follow [Reading and copying text](docs/reference.md#reading-and-copying-text). Verify hierarchy,
long names, 200% text, 100% desktop DPI crispness and copying across hosts. Recover clipped labels with touch and keyboard in both schemes.

Pass the same scheme options to `applyKeptScheme` before paint and `useSchemeCommands` inside
`CommandsProvider`. The command palette offers Light, Dark and System. Keep motion and sounds opt-in.
Pair action buttons that carry a clear semantic meaning with `icon={<Icon name="…" />}` so they follow
`ActionDisplay` (`'icons'` with `Tooltip` by default, `'both'`, or `'labels'`), wired via
`applyKeptActionDisplay`, `useKeptActionDisplay`, `ActionDisplayProvider`, `ActionDisplayChoice` and
`useActionDisplayCommands` (with optional `look.actionDisplay` theme default, R3 verb protection on destructive
and `hold` actions, and per-button `actionDisplay` overrides).
Pass the language's words and locale to `WordsProvider` and update `document.documentElement.lang`.

The starter pairs Ashfall with an explicit `AppShell` and a Lucide `IconProvider`. If you change the base
theme, review both. `THEME.iconPack` is an ID. Import the corresponding pack object using the entry shown
by `sigrid-catalog --packs`. The frame is the app's own: a theme change never moves the navigation.

## Choose a part by its job

Use [ArtCraftDocument](docs/reference.md#artcraft-documents) for local PDF and Office files. Start with
preview, offer edits on a copy when requested and expose only authorised tools in live agent mode.
Use `AttachmentViewer` for pages the app already renders.
For chat, pass files as `Chat.attachments` and `ChatMessage.attachments` for automatic ArtCraft previews.
Use `ChatAttachmentButton` in cards and `documents.agent` for authorised live editing. See “Chat attachments”
in the installed `docs/ai-documents.md`. Test a read, a write, stop, undo and reopening a saved copy.

Use `SnapshotCard` for a time-stamped reading and `ComparisonList` for offers. For availability, share the
excluded dates between `Schedule` and the date fields. See [offers and dates](docs/chat-offers-and-ranges.md).

Classify each exported part by what it does for the person using it. Pick the part that covers the
requested interaction. State, implementation size and the weight of a dependency do not determine the level.

| Showcase section | What the part provides | Examples |
|---|---|---|
| Primitives | One reusable control, gesture, surface or display | `Avatar`, `Swatches`, `Combobox`, `PinInput`, `Sparkline` |
| Components | A combination of parts for one local need | `AvatarGroup`, `ColorPicker`, `Tree`, `PromptInput`, `Conversation` |
| Assemblies | A complete task coordinating parts, actions and states | `AvatarPicker`, `ColorMatch`, `Chat`, `DecisionInbox`, `ExtractionReview` |
| Layouts | The frame, navigation and regions of the app | `AppShell`, `ThemeShell`, `Panel` |

Before using a `Button`, `Select` or `Input` for a choice, find the need in
[Choose the control by the need](docs/screen-rules.md#choose-the-control-by-the-need).

Use the import returned by the **installed** `sigrid-catalog` for each name, including its types.
For example, `AvatarPicker` is an assembly available from `/avatar-picker`. Charts are components
available from `/chart`. Older imports can remain valid through compatibility exports.
Use the catalogue path in new code, examples and generated code. See [screen rules](docs/screen-rules.md#choosing-parts).

For an app or website background, check the installed `MaterialSurface` textures in the
[motion guide](docs/motion.md#media-state-changes-and-feedback). `node-pulse` is decorative.

For software diagrams, start with the question in [21 worked examples](agents/diagrams.md).
Use [Diagram](docs/diagrams.md) for a named notation, `diagramPlugin` / `createDiagramPlugin` for `sigrid-diagram` JSON in `Chat`, `MarkdownBlocks` and `MarkdownDocument`, and `createGenerativeDiagrams` for `Diagram` inside `sigrid-ui`.
For a repository, cite the files and symbols behind each connection outside the fence. Leave unsupported
connections out. Use `MermaidDiagram` for Mermaid source. To explore a service map with groups and
running paths, use `GraphCanvas` with an accessible name. Follow [A diagram read at a glance](docs/patterns.md#a-diagram-read-at-a-glance):
kinds in colour (`colored`), areas, coloured lines, a `flow` on the lines of a process or route it shows (running or
represented), `details` and a `GraphLegend`.

For one stable shortcut bank use `ActionKeys`. For one intersection of two sets use `ActionMatrix`.
Both are components. Compose the full search, switchable views and local presets with `ActionLauncher`
from `/assemblies`. For a command by name, `CommandPalette` accepts a preview and secondary controls.
Follow [paired choices and quick launch](docs/patterns.md#paired-choices-and-quick-launch).

For corrections before an approval or answer, pass `fields` (`RequestField`) on `PermissionRequest` or `Inquiry` and
validate every value on the server. For a return summary, put `DecisionInbox` above `ChangeSummary` in a `Column`
(`ChangeSummary` also accepts `variant="plain"` inside a raised `Card`). See
[editable requests](docs/chat-editable-requests.md). For AI workflows inside or outside `Chat`, use `MatchReview`
(`/assemblies`) for classification and mapping review, `ActionChecklist` (`/components`) for editable plans,
`ArtifactCard` (`/components`) for generated outputs, and **host-only** `ActionReceipt` (`/components`, never in
`SIGRID_GENERATIVE`) for completed autonomous actions with optional Undo.

## How to build a screen

When a task spans views or states, identify what the person follows and what changes around it. Use the same
source for the reference in each view. Before finishing, follow one item through the transition and check that
you can still identify it. See [Keep a reference across views](docs/patterns.md#keep-a-reference-across-views)
and the bill review and receipt in [Pocket Ledger](agents/examples/wallet.tsx).

1. Start from `AppShell` — or `ThemeShell` (`@acaprino/sigrid/layout`) when a named frame fits the app (`frame: FrameId | FrameDef`, required: no hidden default, and no theme supplies one) — and fill only the regions the screen needs (`docs/patterns.md` says what goes where). `ThemeShell` takes brand, places, tools, status (placed in `AppShell status` under the bar), inspector and content once, allows overriding any `FrameDef` field as well as per-place `measure`/`ground`, falls back from `tabs` or `dock` to `sidebar` above five places, keeps `sidebarExtra` reachable with the same `DrawerButton` → `Drawer` gesture across `rail`/`tabs`/`drawer`/`keys`/`dock`/`strip`/`switcher`, and converges on narrow frames (`useAppShell().sidebar === 'drawer'`) to `PageHead` + `BottomTabs` (up to five places) or `Drawer`. Choose
   the navigation before the screens (`docs/patterns.md`, «Choosing how to move around»): one part holds the places of
   the app, the same places on a computer and on a phone. The
   frame measures its own width and gives way by itself: do not write breakpoints for the sidebar or the inspector.
   It has two forms: with lines (the default) or `frame="sheet"` (Xiox's: the work area one sheet on the window's
   ground). Lay a region out inside with `Panel`.
   For an editor with a collection beside open documents, see [Workbench](docs/patterns.md#workbench).
   Use `ThemeShell frame="workbench"`, `DocumentTabs` in `tabs` and `SplitPane direction="column"` for results below the editor.
   Choose [summaries and secondary actions](docs/patterns.md#summaries-and-secondary-actions) per component.
   Look up `Disclosure`, `FieldGroup` and the host in the installed catalogue. Use `details` for secondary
   information, `collapseBelow` for a measured pane and `contextualActions` for optional commands. Keep
   recovery and consent visible. Check focus across widths, a field error inside the fold and a touch device.
   Check [theme defaults](docs/reference.md#row-actions-and-summaries) before adding local overrides.
   Ashfall and Office Pro use contextual row actions. Meridian and Office Pro show disclosure and tool call summaries only while closed. Pin essential commands with
   `contextualActions={false}` and keep a needed summary with `summaryWhen="always"`. Never branch on a preset name.
   Check **Components → Row actions and summaries** with inherited and explicit values.
   Keep inherited props unset when saving or generating an app.
   In a Tauri app (desktop and mobile), mount `<TauriNative />` (or `useTauriNative`) from `@acaprino/sigrid/tauri`
   once at the app root to automatically wire host markers and overscroll lock (`useNativeHost`), Android Back
   overlay dismissal and double-press root exit (`useBackNavigation`), auto-subscribed mobile interaction haptics
   (`useHaptics`), mobile system-bars theme + ground sync (`set_system_bars` on Android and iOS), optional first-paint
   reveal / splash release (`ready` / `useWindowReady`), and optional native OS menu bar sync from `CommandsProvider`
   (`nativeMenu` / `useNativeMenu`). Take desktop window controls (`DRAG_REGION`, `useWindowControls`), taskbar/dock
   progress & badges (`useTaskbarProgress`, `useAppBadge`), OS accent colour (`useSystemAccent`), native context menus
   (`popupNativeMenu`), native file/message dialogs (`createNativeDialogs`, keeping forms and irreversible questions in
   Sigrid `Dialog` and `ConfirmDialog`), and native share/clipboard (`createNativeShare`, `createNativeClipboard`) from
   the same entry, as well as the window's own state (`useWindowState`: a quiet bar in an inactive window, square
   corners when it fills the screen, the room of macOS's own buttons), a close that waits for unsaved work
   (`useCloseGuard`), files dropped from the system (`useNativeFileDrop`), deep links, notifications, the opener,
   start at login and the updater. The entry is page side only (inert in browsers). Inside the host the parts behave
   as a program's by themselves, from the marks `useNativeHost` writes: the arrow on controls, no ghost drag of
   pictures and links, no page zoom, no fill left lit after a tap. An app writes no CSS for it, and a theme does not
   change with the system. The native side of the system bars, the safe areas and keyboard, the first frame, the
   system accent and the share sheet is the toolkit's own plugin, `crates/tauri-plugin-sigrid` (Rust, Android Kotlin,
   iOS Swift; `<TauriNative plugin />`, `SIGRID_PLUGIN`, permission `sigrid:default`), which an app takes by git at
   the tag of its toolkit. The rest of the native skeleton (`desktop.rs`, `tauri-plugin-haptics`, the capabilities
   from `TAURI_PERMISSIONS`) is the tauri-app-builder plugin's, a separate and optional plugin
   (`acaprino/tauri-app-builder`, profile `--ui sigrid`): neither needs the other.
2. [Choose a part by its job](#choose-a-part-by-its-job). The usual entries are `@acaprino/sigrid/primitives`,
   `/components`, `/assemblies` and `/layout` (the frame). The main entry, `@acaprino/sigrid`, holds what does not
   draw (themes, density, words, motion, media queries). The catalogue says which entry exports each name: do not
   guess it. Optional heavy parts have entries of their own (`/table`, `/virtual`, `/reorder`, `/widget-grid`, `/avatar-picker`, `/rich-text`,
   `/graph`, `/terminal`, `/dock`, `/code`, `/markdown`, `/mermaid`, `/geo-map`, `/chart`, `/motion`, `/generative`; the graph canvas needs `@import "@acaprino/sigrid/graph.css"` (static notation and default `diagramPlugin` / `createDiagramPlugin()` can omit it; `{ diagram: Diagram, interactive: true }` requires it); the terminal brings
   xterm's stylesheet itself, so an app imports none; `/mermaid` needs `npm install mermaid`, an optional peer; `/geo-map` (`GeoMap`, a map with a pin and a radius in metres) needs `npm install maplibre-gl@6.23.0`, an optional peer; a terminal keeps its keys, and the ones the app keeps are `appKeys`).
   In `Chat`, represent rich turns as an ordered list of `ChatMessage.parts` (`ChatPart`) and register app components
   in `Chat.cards` with `defineChatCard` ([Cards of the app in a conversation](docs/ai-documents.md#cards-of-the-app-in-a-conversation)),
   preferring `parts` over legacy per-category fields (`thoughtSteps`, `inquiries`, `permissions`). Pass `Chat.plugins`
   for fenced blocks inside assistant prose: `generativePlugin` (`@acaprino/sigrid/generative`), `diagramPlugin` /
   `createDiagramPlugin` (`@acaprino/sigrid/graph`, with default zoom, raw source toggle and SVG/PNG export) and
   `mermaidPlugin` (`@acaprino/sigrid/mermaid`). Use `RequestField` (`fields` on `Inquiry` / `PermissionRequest`) for
   editable corrections, and compose `MatchReview` (`/assemblies`), `ActionChecklist` (`/components`), `ArtifactCard`
   (`/components`) and **host-only** `ActionReceipt` (`/components`) standalone or in `Chat.cards`.
   For model-generated interfaces use `@acaprino/sigrid/generative` and the
   [39 core parts + 7 chart adapters + 1 diagram adapter inventory](docs/ai-documents.md#available-generative-parts).
   Use `SIGRID_GENERATIVE.prompt()` with `GenerativeSurface` and `.prompt({ mode: 'fenced' })` with
   `generativePlugin({ actions, onAction })` in `Chat`. Opt into charts with `createGenerativeCharts` (7 charts from
   `/chart`) and diagrams with `createGenerativeDiagrams({ Diagram })` (21 diagram types from `/graph`). Keep standalone
   actions disabled until streaming ends. Define allowed intents, validation and confirmations in `actions`. Recheck
   permissions in the host. Keep essential facts in view with `Note`. Use `Popover(label, body)` for optional text on
   request. `MatchReview`, `Checklist` (`ActionChecklist`) and `ArtifactCard` are available in `SIGRID_GENERATIVE`;
   **`ActionReceipt` is host-only and never in `SIGRID_GENERATIVE`**: the host alone reports completed actions and
   offers Undo, just as `Inquiry` and `PermissionRequest` stay host components outside the generated program.
   Use `@acaprino/sigrid/generative/core` (including `g.nullable`) for parsing without React. Never inject model HTML.
   For statistical charts, give the plot an `aria-label`. Use `formatAxis` for compact numeric ticks, `formatValue`
   for full tooltip values, `referenceLines` for a named target and a dashed line for a series such as a forecast.
   `referenceBands` shades a range of values or a stretch of the category axis. Two measures over the same categories
   (bars and a line, or two units) are a `ComboChart`: `as` on a series chooses bars, a line or an area, and
   `axis: 'end'` reads it on a second value axis.
   A donut (`PieChart`) or `RadialGauge` can show its total or main measure with `centerValue` and `centerLabel`.
3. Write no class of your own. The tokens are what the toolkit's parts are made of, and what a part added to the
   toolkit uses: `bg-paper`, `bg-raised`, `text-ink`, `text-ink-soft`, `text-ink-mute`,
   `border-line`, `bg-selected`, `bg-accent`, `text-accent`, the radii `rounded-sm|md|lg`, the shadows
   `shadow-xs|sm|md|lg|float`, the sizes `h-(--control-md)`, `min-h-(--row-height)`, `px-(--pad-md)`. An app lays out
   with `Column`, `Cluster`, `Split`, `Grid`, `Cell`, `Spacer`, `Section`, `ScrollArea`, `Page`, `Text` and `TextList`, and turns the
   rule `own-class` on (below). `Cell` is for the one part that sits differently from the others: it lines up by itself,
   takes the room they leave, or is two columns of a `Grid` (`docs/patterns.md`, «Inside a region»).
4. Give each place of the app an address (the starter keeps it after the `#` of the URL), so that a link, the
   browser's Back and `sigrid-look` reach it. Hold the screens of the places in `Places` (`@acaprino/sigrid/layout`)
   and draw the screen before its data (R15, [The screen before its data](docs/patterns.md#the-screen-before-its-data-r15)):
   import every screen (never `React.lazy`), draw its head, toolbar and regions at once, put a `Loading` of still
   `Skeleton` shapes only where a value has not arrived, and keep the old values while they refresh.
5. [Check your work](#check-your-work) and try the flow with real interactions.

## Interaction philosophy (for developers and coding agents)

- Choose the [least interruption that works](docs/screen-rules.md#feedback-and-overlays). Start in place.
  Use `Tooltip` for a name, `Popover` for local options, `Toasts` for a result and `Note` for a condition
  that persists (`tone="progress"` while work goes on, never `info`; say a state once). Use `Drawer` for side navigation or `FullscreenMenu` for a full-window chooser, a bottom `Sheet` for a short phone task and `Dialog` for a
  focused task. Keep the person's place and return focus when the layer closes.
- Follow [Actions, progress and navigation](docs/screen-rules.md#actions-progress-and-navigation).
  Check actions before hover, intermediate states with colour and motion removed, and the same destination
  through sidebar, rail and drawer. For formatted input use the editor's **Paste format** menu.
- Register shared actions with `useCommand` inside `CommandsProvider`. Connect buttons with `command`
  and use `onAction` for local work. Never pair either with `onClick`. Return the write's promise and
  reject, throw or return `false` on failure so feedback reflects the result.
- Perform routine reversible actions immediately. Supply `undo` and connect `useInteractionUndo` to `Toasts` once,
  including retry on failure. Ask once in `ConfirmDialog` before a sensitive or irreversible action.
- Follow the [Motion Primitives + Sigrid shell protocol](docs/motion.md) (owner's rule of 2026-12-15).
  Use the control's own feedback first. For example, `NavDock` and `NavStrip` already move the selection mark.
  For a separate effect, use the tree-shakeable `@acaprino/sigrid/motion` entry. Never duplicate a built-in cue
  or write app keyframes, animation loops or bare `motion` wrappers.
- Keep motion [ADHD-first](docs/motion.md#adhd-first-motion): it explains a change and stays within its budget.
  Keep idle controls and skeletons still. Optional continuous decoration uses the `loop` movement. `MotionChoice` lets a person hold loops, pointer effects
  and signals from elsewhere with one switch each (`withCause` for an app's own Focus command).
- Inherit `MotionProvider` by default. Where supported, `animated` overrides the provider's enable switch for
  that part. Keep the user’s opt-out intact. The named movement, preset and system reduced-motion preference still apply. Rich (`premium`)
  includes bounce and stagger by default. Calm (`calm`) shortens transitions and defaults to neither effect.
  Minimal (`quiet`) keeps only essential feedback. Keep actions, focus and state updates immediate in every mode.
- Keep micro-interactions opt-in. Use `Button morph` for async feedback, `hold` or `SlideToConfirm`
  for deliberate gestures with a visible consequence and `Button glass` only over media. Never stack a hold, slide and dialog for one decision. Respect reduced motion and transparency.
- Point at something new with `Attention trigger={…}`: one pass of light when the trigger changes, around a
  control or inside the `Toolbar`, row or `Card` it lights. Never loop it or use it to decorate. Keep a still
  `Dot`, `Count` or `Badge` beside it. The theme chooses its form (`attention: 'sheen' | 'laser'`).
- Reuse the built-in cues, touch gestures and selection behaviour. On a phone, pull to refresh is `ScrollArea onRefresh`, a list settles on the start of a group with `ItemGroup settle`, and the frame fades its content before a `PillBar` in `AppShell bottomBar` by itself:
  write none of them in the app. Follow the
  [implementation examples](docs/screen-rules.md#commands-and-undo) and [motion guide](docs/motion.md).

### ADHD-first flow principles

Apply the [five flow principles](docs/screen-rules.md#adhd-first-flow-principles) alongside R1–R15.

1. Save drafts, keep earlier answers visible and provide a clear way to resume.
2. Allow capture with one field. Keep at most five primary choices visible, preview visual options in place
   and show one step at a time. Give empty and finished states a next action.
3. Coordinate colour, motion and sound. Distinguish completing a task from saving it.
4. Use concrete times. Avoid loading flashes under 300 ms and let long jobs continue in the background.
5. Keep overdue items neutral, validate after a gesture and suppress non-urgent interruptions during focus.

## The rules that are broken most often

Consult [the detailed screen rules](docs/screen-rules.md#the-rules-that-are-broken-most-often) for the controls
you use. In particular, keep one clear visual priority and at most one solid action per region. Never nest
raised cards. Keep navigation, shared tools and filters in place while content changes. Use `Count` on
navigation only for actionable queues. Keep list rows aligned and group them with `ItemGroup`.
Align group titles, section headings, navigation column headers (`SidebarRow`, `ToolbarBrand`, `WorkspaceSwitcher`) and
list search magnifiers at 0px with the inline-start edge of the row content below them (icons, indicators or labels,
ignoring hover/selection highlight padding; outer card edge only over visible bordered card grids; leading collapse
toggles in `toggle="head-start"` and `top="unified"` keep inline-start per R14) across sidebars, drawers, trees, menus,
selects, command palettes, lists, field groups and pickers (owner's rule of 2026-12-15, checked by `auditPage`
`group-align`).
A small control never takes a row of its own under a row with room at its end: the sidebar's collapse button sits in
the `SidebarAccount` row, the header's row or the frame's top row (owner's rule of 2026-12-21).
Take every space from the scale (4, 8, 12, 16, 24, 32px through `Column`, `Cluster` and `Grid` `gap`), keep three
levels on a screen (inside a group, between siblings, between sections) and more room above a large title than under it.
Maintain one page heading and use the component's heading level when nesting sections.
Return focus with `focusContent`, `focusCurrent` or `focusInvalid`. Use logical sides and the host's height.
Do not query internal slots, bypass runtime guards or add app-specific CSS.

For [guided flows](docs/patterns.md#single-step-guided-flows), keep progress and navigation outside the
scrolling step. At the same viewport, compare the position and size of each shared control before and after
Next, Back and opening details. The same point must still hit the same control, even when its label changes (R14).

For navigation and editing tools, see [the title bar and its toolbar](docs/patterns.md#the-title-bar-and-its-toolbar).
Check the full keyboard path through a `Ribbon`, including Tab into the newly selected tools. In a `ToolRail`,
verify that arrows cross closed menus. Use `primaryDisabled` on a `ToolbarSplitButton` when its other
actions remain available.

## Check your work

Use [Checking a Sigrid app](docs/checks.md) for command selection, configuration, exception syntax,
exit codes, version differences and interpreting coverage. Keep `own-class` enabled and fix findings
at their source. Keep exceptions narrow and justified.

- In a starter, run `npm run build && npm run audit && npm run look`.
- In an existing app run the project's build and tests. With configured browser pages, one
  `npm exec --no -- sigrid-audit --look --json` covers static and browser checks. Otherwise pass
  `--url` for each changed page. Verify the source count and actual views before claiming a pass.
- Exercise the changed flow at 390px and 1440px in both schemes. Check keyboard, touch, focus,
  hierarchy and continuity. Use [`auditPage`](docs/checks.md#measure-a-state-after-an-interaction)
  after opening a dialog or later step. Report fixes, findings and unverified states.
- Follow [the row spacing rule](docs/screen-rules.md#actions-progress-and-navigation). Check the
  highlight at rest, on hover, keyboard focus, press and selection. Report disabled source rules
  from `source.coverage.disabled`, especially `own-class`.

### Read-only reviews

Keep project files and real data unchanged. Review the project scripts, browser targets and configured
`serve` command before running them. Use a disposable environment with isolated data and services for
writes, Undo, autosave, retries or simulated errors. Without isolation, inspect code and safe read-only
states, then report the remaining gaps in the [review format](docs/design-laws.md#a-review-written-down).

## Work on the toolkit itself

Apply the [mandatory coherence review](#mandatory-coherence-review-for-every-sigrid-change) to every edit.
For toolkit capabilities, also follow [Cross-page coherence and completeness](#cross-page-coherence-and-completeness).

When working in Sigrid's repository, use the [internal maintainer review guides](maintainers/README.md). Before drawing, tuning or extending any icon set, follow its pack technical specification sheet in [docs/icons/README.md](docs/icons/README.md) and the **no cross-pack fallback axiom**: every official pack maps all `ICON_NAMES` and `CHROME_GLYPH_NAMES` from its own set (never falling back to `DREAMDIVER_ICONS` or another pack — when an upstream set lacks an exact match, pick the semantically or graphically closest icon from that same upstream set).

Keep the [component and design provenance register](docs/component-provenance.md) up to date in the same change
that adds, replaces or removes a source for a component, token, motion, icon, sound or other asset. Record the
upstream project and item, its direct link and known version or commit, the Sigrid file or symbol, and whether
Sigrid copied, adapted, integrated or drew inspiration from it. Keep licences and dependency pins in
[`THIRD_PARTY.md`](THIRD_PARTY.md).

Keep task routing here, detailed screen guidance in `docs/screen-rules.md` and the CLI contract in
`docs/checks.md`. Link those guides from `llms.txt`, the plugin skills and the app instructions.
Keep pattern aliases and study-to-demo links in `showcase/search-terms.ts` alongside changes to demos
and studies. Define each original scenario's task, Italian title, area, visual family, patterns, demo and optional study in
`showcase/scenarios/catalog.ts`. Register its interactive example in `showcase/scenarios/stage.tsx` and
exercise its outcome in `test/browser/scenarios.spec.ts`. App names and sources come from the studies.
Run `npm run agents` to refresh the packaged search index.
Keep the showcase's copyable commands compatible with the release they install. Maintain the starter instructions
in `agents/starter/AGENTS.md`. The app examples live in `showcase/written/`. The diagram examples in `agents/diagrams.md` come from `showcase/diagram-examples.ts` and `showcase/diagram-guide.ts`. Regenerate the catalogue
and examples with `npm run agents` and verify with `npm run agents:check`.

### Change toolkit code

- Add a part only when an app needs a missing function that other apps can reuse. A drawing that
  [belongs to one product](#what-belongs-to-one-product) stays in that app. [Classify each part by
  its job](#choose-a-part-by-its-job), even when several share a demo or an optional entry. Keep the showcase
  sidebar in the order **Primitives → Components → Assemblies → Layouts**. Give each part a discoverable
  example in its own section.
- Source dependencies follow `src/primitives` → `src/components` → `src/layout` → `src/assemblies`.
  Import only from the same or earlier levels (see `test/layers.test.ts`). Export the part from its level
  or dedicated entry. Keep compatibility exports in `src/compat` and use the canonical path in
  the catalogue and examples.
- **Every new component or animation in Sigrid MUST follow the Motion Primitives + Sigrid shell protocol
  (owner's rule of 2026-12-15):**
  1. Identify the triggering action and reuse a [named movement](docs/motion.md#transitions-by-component) when it fits.
     Start from the matching **Motion Primitives** (`ibelick/motion-primitives`, MIT) pattern. Never hand-roll CSS
     keyframes, raw rAF loops, ad-hoc WAAPI transitions and bare `motion` calls. Expose standalone motion primitives
     tree-shakeably under `src/components/motion/*` → `@acaprino/sigrid/motion`, or wire core interactive animations
     inside the lazy `motion-impl` chunk (`src/internal/motion-primitives.tsx` / `src/internal/motion-impl.tsx`).
  2. Wrap every animation inside Sigrid's configurability shell (`useMotionBridge` + `MotionEngineRoot` in
     `src/components/motion/shell.tsx`, or `resolveMotionSpring` / `allowsMotionBlur` / `MOTION_PHYSICS` in
     `src/internal/motion-registry.ts` + `useMotion` in `src/internal/motion.ts`) so `MotionProvider`, `MotionChoice`
     presets, `pace`, per-movement toggles and speeds, `effects` (`bounce`, `stagger`, `follow`, `swing`)
     and OS `prefers-reduced-motion` always govern it. In the bridge, check `plays` before starting an effect.
     Use `movementPlays` for named switches. Only a matching `settings.on` entry can enable a keyboard movement
     or an extra Rich movement in Calm. `settings.off` takes precedence. Minimal still excludes nonessential movements.
  3. Keep Sigrid light and clean: **zero static `motion` imports** in `index`, `primitives`, `components`, `layout`
     or `assemblies` (enforced by `test/layers.test.ts`); zero new npm dependencies (use native `ResizeObserver` /
     `useElementSize` and Sigrid `<Icon>`); scoped `AbortController` listeners with fine-pointer touch gating and zero
     global document pointer leaks; theme tokens + `src/styles/theme/motion.css` / `accessibility.css` (`forced-colors`)
     for visual effects; unbroken `textContent` and immediate static fallbacks when motion is off or reduced.
  4. Register new movements in `MOVEMENTS` in `src/internal/motion-registry.ts`. Reuse `MOTION_PHYSICS` spring
     profiles. Keep first-paint tokens, settings labels, the showcase, [motion guide](docs/motion.md),
     provenance, licences and the catalogue in sync.
  5. Keep the [ADHD-first rules](docs/motion.md#adhd-first-motion): the budget and the causes are contracts in
     `test/motion-rules.test.ts`, and `test/browser/systems/motion-stillness.spec.ts` fails for a part that keeps a
     transition or animation time with motion off or reduced. Gate a third-party part's own transitions the same way.
  6. **Prevent motion, CSS, FLIP and stacking collisions (enforced by `test/motion-rules.test.ts`):**
     - *Single driver per property and steady `transform-origin`:* never drive the same property (`scale`, `transform`,
       `width`) from two engines at once — never combine CSS `:active { scale }` with JS `pressable()` (`Button`) or
       with a `@keyframes` resetting `0% { scale: 1 }` on release/selection, keep every `:active { scale }` rule inside
       `src/styles/theme/motion.css` under `@media (prefers-reduced-motion: no-preference)` and `:root[data-motion]`
       with `:not(:disabled, [data-disabled], [data-no-press-scale])`, never set `transform-origin` only on a transient
       pseudo-state (`:active`, `:hover`, `:focus`, `[data-active]`, `[data-dragging]`), never reuse a global one-shot
       animation attribute (`[data-pop]`, `[data-peak]`) as a resting capability marker without excluding the host slot,
       and keep pre-completed states still on first paint.
     - *Shared-layout FLIP and stacking isolation:* items hosting a shared `layoutId` (`Highlight`, `AnimatedBackground`,
       `MorphingDialogTrigger`, `MorphingPopoverTrigger`) must never scale on `:active` (respond with surface wash or
       stamp `data-no-press-scale` so FLIP never measures a shrunken rect and applies an inverse `1/scale` rebound, and
       CSS `scale` never forms an item stacking context). Put `isolate` on the shared group/list container (never on
       individual items), use `-z-10` on filled background pills (`Highlight`, `HoverFollow`) so they glide behind all
       sibling labels and icons, and use `z-10` (`pointer-events-none`) on transparent border rings or edge bars
       (`ChoiceCards`, `ToolbarTabs`, `BottomTabs`) so later `position: relative` siblings never paint over backward
       travel.
     - *[Navigation rows](docs/motion.md#navigation-rows).* Hover, press and selection on `Sidebar`, `Rail`, `Drawer`
       and `NavList` rows all change in one frame with no `HoverFollow`, no `Highlight` and no colour easing: the
       hovered row paints its own tint at once, a pressed unselected row darkens below the chosen fill, and the chosen
       row draws its own tint and bar in the frame it becomes current (the owner's choices of 2026-12-18 and
       2026-12-21). [Trace them](maintainers/testing.md#navigation-marks) when changing navigation rows, `HoverFollow`,
       the shared row or its container.
     - *Bounded physics and pure React updaters:* keep unbounded-travel markers critically damped (`calm` for
       `Highlight`, `AnimatedBackground` and `Turn`; `follow` matching the 90 ms `faster` budget for `HoverFollow` and
       hover `AnimatedBackground`, ζ >= 1, zero overshoot), keep `HoverFollow` free of inter-row gap flicker and double
       CSS `:hover` fills under `[data-hover-follow]`, keep contained elastic thumbs (`Switch bouncy`) strictly inside
       their track inset (`travel * overshoot < inset`), and never invoke parent `on*` callbacks inside React
       `setState((prev) => ...)` render-phase updaters.
  7. Exercise the trigger in Rich, Calm, Minimal, off and system reduced motion — using realistic held pointer presses
     (~80 ms `mouse.down` → `mouse.up`, not 0 ms synthetic clicks alone) whenever press and release transitions meet.
     Check the individual switch, speed and pace. Interrupt or repeat the action and confirm focus, text, hit targets
     and the latest state.
- **Every change keeps Sigrid fast and light (owner's rule of 2026-12-15).** Follow
  [the performance rules](maintainers/performance.md) in all code, always:
  1. Write on `<html>` or `<body>` (a custom property, an attribute, a class) only a value that changed, read every
     measure before the first write, and put what the first layout needs in place before layout effects. Never ask
     `getComputedStyle` what an attribute already says.
  2. Do no work when a module is imported, keep hot arithmetic free of allocations and memoise a pure function whose
     arguments come back. A function that applies a look does nothing the second time.
  3. Keep development checks behind `process.env.NODE_ENV` and never bake a mode into `dist`.
  4. End every selector with a class, an attribute or a tag outside any `:is()`/`:where()` list, say a long list once,
     and keep `color-mix()` declarations together.
  5. Keep a default that weighs (an icon pack, a sound bank, words) out of the code every app loads, give heavy parts
     their own entry and leave nothing with an effect at the top level of a module. Write every class and every
     `data-slot` whole: an app's build keeps only the rules whose names it finds (`sigrid()`, `bin/css-optimize.mjs`).
  6. Measure the built starter against `develop` at the same moment, in Chromium and Firefox, with
     `scripts/perf.mjs`, and write the numbers in the pull request. A faster form that would change the look or a
     default is the owner's decision. A whole pass is the agent `.claude/agents/sigrid-optimizer.md`, step by step.
- Start a new source file with a comment describing it. The catalogue reads that comment. Regenerate
  after changes to props, arguments, comments, public entries or example sources. Keep `agents/starter`
  hand-written. Test its types and app rules alongside the examples.
- `showcase/canvas/antidraw` is code copied from Antidraw. It keeps its own style and its jsdom tests. Change it with
  small marked patches, as [its README](showcase/canvas/antidraw/README.md) says.
- A deliberate exception to the scale (such as a mark sized by its datum) belongs in `OWN_PARTS` in
  `bin/page-audit.mjs`. Use `KNOWN` there for an outstanding toolkit issue. Fix a faulty component
  in Sigrid so every app benefits.
- Pin dependencies to exact versions and list them in [THIRD_PARTY.md](THIRD_PARTY.md).

### Verify the toolkit

```bash
npm run agents:check
npm run design:check
npm run typecheck
npm run showcase:typecheck
npm run typecheck:test
npm run build
npm test
```

Give each component its own Playwright E2E spec in `test/browser/components/<part>.spec.ts` (and each core engine or
shell system its own spec in `test/browser/systems/<system>.spec.ts`), mounted in the isolated
bench (`showcase/test-bench.html` via `showcase/bench/<part>.tsx`) and validated with the shared contract helper
(`test/browser/helpers/component-contract.ts`) for behavior, keyboard/pointer/touch interaction, Web Audio cues, live
viewport and container resizing, adaptivity (390px and 1440px, light/dark, `dir="rtl"`), and `auditPage`. Follow the
full specification, authoring rules, templates and retirement checklist in
[the Sigrid testing framework guide](maintainers/testing.md). Fold bug fixes and regressions into the owning
`test.step` of the existing component or system spec via live `setBenchState` instead of adding a new top-level
`test()` page reload per fix, and assert real physical or user-visible invariants across realistic distances
(tall vertical lists as well as short horizontal strips) rather than overfitting unit tests to arbitrary internal
numbers or forced overshoot ranges. Retire legacy
jsdom UI tests and bundled browser cases progressively only after the Playwright spec covers every assertion; keep
Vitest for pure non-UI contracts (layers, tokens, contrast, i18n words, CLI tools, release files and export checks).
For long work, open a draft pull request early: its CI runs the full suite on several machines at once
([how](maintainers/testing.md#in-ci)).
If local compilation is unavailable, the `agents` artifact from a failed CI run contains the regenerated
`agents/` directory.

### Releases

Target `develop`. Each merge of `develop` into `main` publishes a new version. The release workflow updates
`package.json`, `package-lock.json` and the plugin manifests, tags `v<version>` and merges `main` back into
`develop`. The default is a patch. The labels `release:minor` and `release:major` select a larger step.
Never change the version or create a tag by hand, replace a published release or move a tag.

Every push to `develop` runs the full suite. For a release PR and the merge into `main`, CI can reuse a
successful `develop` push only when the merge has the exact same Git tree as its second parent. After
the version bump, Release still builds, checks design and types, runs the unit suite and verifies the packed files. Manual releases and merges without
a verified match run all tests.

### Cross-page coherence and completeness

Whenever you add, rename, change or remove a toolkit capability (a frame or top-bar form, navigation pattern, theme,
look dial, icon pack, sound pack, font or component), update every showcase page, composer, example and guide
that enumerates or demonstrates its siblings in the same change. Never update only `src/` and one demo page while
leaving composers, galleries, examples or docs showing an older subset.

- **How to find every place before finishing:** grep `showcase/` and `docs/` for an existing sibling value (for example,
  grep for `'unified'` or `'sheet'` when touching frame/top forms, `'rail'` when touching navigation, or an existing
  theme id when touching themes) and verify each hit is updated — including option lists, miniature previews,
  live previews (e.g. mounting real `DocumentTabs` in `top="unified"`), and generated code snippets.
- **Surfaces to keep in sync by area:**
  - *Frames, top bars and navigation (`src/layout/app-shell.tsx`, `src/layout/theme-shell.tsx`, `src/frame.ts`):*
    `showcase/frame-composer.tsx`, `showcase/demos/layouts.tsx`, `showcase/nav-patterns.tsx`,
    `showcase/written/`, `showcase/canvas.tsx`, `docs/patterns.md`.
  - *Shaders:* Keep studies useful for app surfaces, website backgrounds or photo treatments. Document the
    use case and provide a still preview. For textures offered by `MaterialSurface`, update the primitive,
    its static fallback, the showcase demo and `docs/motion.md`. Gallery studies have their own
    controls. Only textures in the installed catalogue are valid for apps.
  - *Look dials, palettes, typography, motion and sound:*
    `showcase/look-panel.tsx`, `showcase/look-state.ts`, `showcase/colors-generator.tsx`, `showcase/typography.tsx`,
    `showcase/motion-gallery.tsx`, `showcase/sound-sets.tsx`, `docs/reference.md`.
  - *Themes (`src/theme-presets.ts`):*
    `showcase/catalog.ts`, `showcase/theme-page.tsx`, the flagship `showcase/*-demo.tsx`, `showcase/overview.tsx`,
    `showcase/look-panel.tsx`, `AGENTS.md`, `docs/reference.md`.
  - *Components, primitives, assemblies and icon packs:*
    `showcase/catalog.ts`, `showcase/shell.tsx`, `showcase/demos/`, `showcase/previews/`,
    `showcase/icon-navigator.tsx`, `npm run agents` (`agents/catalog.json`), and the
    matching isolated bench (`showcase/bench/<part>.tsx`, `showcase/bench/registry.ts`) + Playwright E2E spec
    (`test/browser/components/<part>.spec.ts` or `test/browser/systems/<system>.spec.ts`) per
    [maintainers/testing.md](maintainers/testing.md).
- **Keep `src/` decoupled from `showcase/`:** do not enforce showcase parity through compile-time type coupling that
  breaks `src/` when exploring or adding toolkit options, and do not add automated checks on Markdown documentation.
  Enforce parity by auditing sibling references before finishing. When a composer or example intentionally omits a
  toolkit option, state why in a short comment beside its option list so the omission is explicit rather than silent
  drift.

## Markdown documentation

Do not add, run, or require automated checks of the repository's Markdown documentation, including its formatting, links, contents, and consistency with code. Review documentation changes by reading them. Test executable behavior, including Markdown input or output where the product supports it.
