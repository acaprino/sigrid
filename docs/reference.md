# Sigrid technical reference

[Project overview and quick start](../README.md)

Paths in code examples start at the repository or installed package root.

## Launch controls

`ActionKeys` and `ActionMatrix` come from `@acaprino/sigrid/components`. Import `ActionLauncher`,
`ActionPreset` (type only) and `CommandPalette` from `@acaprino/sigrid/assemblies`.
Use the [paired selection example](patterns.md#paired-choices-and-quick-launch) and look up each name
in the installed catalogue for its prop contract.

## Rates and availability

See [offers and dates](chat-offers-and-ranges.md) for `SnapshotCard`, `ComparisonList`, blocked dates,
quick choices and the two conventions for the end of a stay.

## Cover type and instruments

Use `Heading size="display"` once for a cover. Choose its semantic level independently. A large figure still
uses the numeric face. A variable face such as Archivo supports different widths for titles and figures.

```tsx
const theme = extendTheme('ashfall', {
  heading: { font: 'archivo', weight: 700, stretch: '80%' },
  numeric: { font: 'archivo', stretch: '108%', displayOnly: true },
  display: { size: 'poster', weight: 800, tracking: 'tight' },
})
```

The display sizes are `compact`, `poster` and `hero`. Tracking is `tight`, `normal` or `open`.
`heading.displayOnly` keeps the face for display titles: the titles of pages, sections and cards stay in the
interface font. `display.figure` (`poster` up to 56px, `hero` up to 96px) enlarges the one figure of a screen,
`Metric size="lg"`, with the same weight and tracking. Choose it when that figure has a few digits. Archivo ships
weights 400 to 800.
`applyDisplayType(root, null)` restores the scale. Stretch accepts 50% to 200% and depends on the loaded face.
`applyFont(root, font, { monoFont: 'geist-mono' })` picks the code face for a manual theme. Pass `null` for
`monoFont` to clear it. Omitting the option preserves the current code face.

From `@acaprino/sigrid/primitives`, use `RotaryDial` for circular adjustment, `RulerSlider` for a graduated
linear value and `WheelPicker` for a discrete list of labelled string values. Supply a controlled value,
`onValueChange` and an accessible name. Numeric controls accept `formatValue` to announce units.
`Slider valueBubble` displays the same formatted value during a drag. For example, use
`formatValue={value => value + '%'}` for volume. Without a formatter the readout uses the number.
The bubble is optional, takes no focus and adds no second screen reader announcement.
`Rating step={0.5}` previews fractions. `ImageCompare` from `@acaprino/sigrid/components` takes two pictures, `before` and `after`, and the
percentage of the first image to reveal. Both images occupy the same rectangle.

For read-only scales in `@acaprino/sigrid/chart`, use `RadialGauge arc needle` to show the first series on
a graduated 270-degree arc. Use `referencePoints={[{ category: 'Mar', value: 10150, label: 'Review' }]}`
on a line, bar or combination chart for a marker that remains visible without hover. Pass the original category
value and select `axis: 'end'` for a secondary numeric axis.

## Selecting a range of rows

Import `DataTable` and `type DataSelection` from `@acaprino/sigrid/table`. Keep selected row ids in
the app. Use `isSelected` and `onSelectedChange` for individual checks. Add
`selection.onRangeChange(rows, checked)` to apply a whole range in one update. The callback
receives the enabled rows with checks in display order, including intervening virtual rows.
Use `rowId` to identify them after sorting. A row with `isSelected(row) === null` has no check.

Drag from a checkbox, or focus a row and hold Shift with Up, Down, Home, End, Page Up or Page Down.
Starting on a checked row clears the range. Starting on an unchecked or mixed row selects it.
Moving back restores previous choices outside the preview. Release the pointer or Shift to apply once.
Escape cancels the range before a surrounding sheet can close.
For a range beyond the visible rows, use Shift with Page Up, Page Down, Home or End.
An ordinary click or Space still changes one check. The header uses `onSelectAll` independently.
See [the table example](../showcase/data.tsx) and [other gestures](patterns.md#direct-manipulation).

## ArtCraft documents

For chat use [Chat attachments](ai-documents.md#chat-attachments) with this same installation.
`Chat` opens supported attachments in ArtCraft and connects `documents.agent` to the live prompt.

Use `ArtCraftDocument` from `@acaprino/sigrid/assemblies` with a browser `File`. It composes
`AttachmentViewer` with [artcraft-web](https://github.com/acaprino/artcraft-web). For page images
your app already renders, use `AttachmentViewer` directly.

Run `npm exec --no -- sigrid-artcraft public/artcraft` at build time with Node 22 or later,
`tar` and, on Linux or macOS, `unzip`. Add `--preview-only` for a viewer without editors.
The command verifies the pinned downloads and reuses an intact installation. To change versions
or add editors later, install in a new directory and set `assets` to its public path.
Serve the directory and all notices on the app's origin over HTTPS or localhost. Serve `.wasm`
as `application/wasm` and `.mjs` as JavaScript. Allow local module workers and blob images.
Editing also requires same-origin frames, WebGL2 or WebGPU and `Uint8Array.toBase64`.
The SDK has no remote document service. The browser only requests assets for the active format.

```tsx
import { useState } from 'react'
import { ArtCraftDocument, ARTCRAFT_ACCEPT, ARTCRAFT_MAX_BYTES, type ArtCraftAgent } from '@acaprino/sigrid/assemblies'
import { FileDrop } from '@acaprino/sigrid/components'
import { Button, Column } from '@acaprino/sigrid/primitives'

export function DocumentPane() {
  const [file, choose] = useState<File>()
  const [agent, connect] = useState<ArtCraftAgent | null>(null)
  const [dirty, setDirty] = useState(false)
  return <Column>
    <FileDrop label="Open document" disabled={dirty} accept={ARTCRAFT_ACCEPT}
      maxFileBytes={ARTCRAFT_MAX_BYTES} onFiles={([file]) => choose(file)} />
    {file && <ArtCraftDocument file={file} editable onDirtyChange={setDirty} onAgentChange={connect} />}
    {agent?.tools.some(tool => tool.name === 'insert_text') &&
      <Button variant="outline" onClick={() => agent.call('insert_text', { text: 'Approved' })}>
        Insert “Approved” at the cursor
      </Button>}
  </Column>
}
```

- **Preview** is the default. One worker per document renders nearby pages, then reads text
  and warnings. Zoom, rotate or open Page text to select and copy it. XLSM and PPTM stay in preview.
- **Edit** requires `editable` and a PDF, DOCX, XLSX or PPTX up to 100 MiB without a password.
  Finish the current cell or comment before switching. Save a copy downloads a new file.
  To store it elsewhere pass `onSave` and reject on failure. Use `onDirtyChange` to guard navigation
  and replacement. A new `File` object closes the old session even when the name matches.
- **Live agent** requires `editable` and a stable `onAgentChange` callback. Manual and agent edits
  share the open document and undo history. Supply the returned `tools` schemas to your own agent,
  authorise each call in your app and await `agent.call(name, args)` before issuing another.
  Leaving agent mode revokes the handle and sends `null`. Treat file text as untrusted input.
  Keep credentials on the server and choose explicitly which outputs may leave the browser.
  After a timeout, check the document before retrying and save manually in the editor.

| Format | Tools offered by the editor |
| --- | --- |
| DOCX | `read_document`, `replace_text({ find, replacement })`, `insert_text({ text })` |
| XLSX | `read_cell({ cell })`, `set_cell({ cell, text })` on the active sheet |
| PPTX | `read_document`, `set_notes({ slide, text })` with slide numbers starting at 1 |
| PDF | `read_document` for page counts and current page, `insert_blank_page` |

The [showcase](http://127.0.0.1:5180/?view=assemblies#artcraft-document) uses local tool calls
approved with buttons. No model or credentials are bundled. Check document warnings and keep
the original, since fonts, embedded objects and unsupported properties may change on export.

## Preview an HTML file

`HtmlFileViewer` from `@acaprino/sigrid/components` reads a browser `File` as UTF-8. For HTML already
in memory, pass `html` and an optional `fileName`. A file takes precedence over the string.
Both inputs have a 5 MB limit (5,242,880 bytes). Pass `HTML_FILE_MAX_BYTES` to `FileDrop` to reject
a larger file before replacing the current selection.

```tsx
import { useState } from 'react'
import { FileDrop, HTML_FILE_MAX_BYTES, HtmlFileViewer } from '@acaprino/sigrid/components'

function LocalDocument() {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  return <>
    <FileDrop label="Choose an HTML file" accept={{ 'text/html': ['.html', '.htm'] }}
      maxFileBytes={HTML_FILE_MAX_BYTES} error={error}
      onFiles={([next]) => {
        setFile(next ?? null)
        setError(null)
      }}
      onRefuse={() => setError('Choose one .html or .htm file up to 5 MB.')} />
    {file && <HtmlFileViewer file={file} />}
  </>
}
```

**Preview** runs in a sandboxed frame. It supports inline CSS and embedded data images, fonts and
media. It disables links and form controls and blocks scripts and external resources. Switching to
**Source** closes the frame. **Source** and **Copy HTML** use the original text, including scripts.
Treat copied markup as untrusted.

The viewer skips preview for documents with more than 50,000 possible opening tags, including
matches in comments. The source remains available in this case and when the host blocks HTML
insertion through Trusted Types.

Use `defaultMode="source"` to start with the source, or control `mode` with `onModeChange`
(`'preview' | 'source'`). Use `fill` in a pane with a defined height.

## Where to find a part

[Choose a part by its job](../AGENTS.md#choose-a-part-by-its-job). The showcase lists these sections in order.

1. **Primitives** (`@acaprino/sigrid/primitives`) provide one control, display, gesture or surface.
   Examples include `Combobox`, `PinInput`, `Sparkline`, `SlideToConfirm` and `Column`.
2. **Components** (`@acaprino/sigrid/components`) combine parts for a local need, such as a labelled
   field, a tree or an audio player. `Conversation` displays messages and `PromptInput` composes a message.
3. **Assemblies** (`@acaprino/sigrid/assemblies`) coordinate complete tasks. For example, `Chat` handles
   the conversation and the reply cycle. Other examples include `DecisionInbox` and `ResponseStream`.
4. **Layouts** (`@acaprino/sigrid/layout`) provide the app frame, navigation and regions. See
   [screen patterns](patterns.md) and [phone layouts](mobile.md) for `AppShell`, `ThemeShell` and `Panel`.

Use `sigrid-catalog` to find the current import. Optional entries group related dependencies and can
span levels. For example, `/terminal` exports the `OverviewStrip` component and the `Terminal` assembly.
The other dedicated entries are `/table`, `/virtual`, `/reorder`, `/widget-grid`, `/avatar-picker`,
`/rich-text`, `/graph`, `/dock`, `/code`, `/markdown`, `/mermaid`, `/geo-map`, `/chart`, `/motion`, `/generative` and `/generative/core`.

The main entry (`@acaprino/sigrid`) provides themes, tokens, fonts, words and helpers. The page side
of a Tauri window lives in `@acaprino/sigrid/tauri` (`TauriNative`, `useWindowReady`, `useWindowControls`,
`useWindowTheme`, `useSnapLayouts`, `useZoom`, `useTaskbarProgress`, `useAppBadge`, `useSystemAccent`,
`useNativeMenu`, `withStandardMenus`, `popupNativeMenu`, `useBackNavigation`, `useHaptics`, `useWindowState`,
`useCloseGuard`, `useNativeFileDrop`, `useDeepLinks`, `createNativeDialogs`, `createNativeShare`,
`createNativeClipboard`, `createNativeNotifications`, `createNativeOpener`, `createNativeBiometric`,
`createNativeAutostart`, `createNativeUpdater`, `SIGRID_PLUGIN`, `TAURI_PERMISSIONS` — all lazy and inert in
browsers). The native side of the system bars, the safe areas and keyboard, the first frame, the system accent and
the share sheet is the toolkit's own Tauri plugin, the crate
[`tauri-plugin-sigrid`](https://github.com/acaprino/sigrid/tree/main/crates/tauri-plugin-sigrid) (Rust, Kotlin and
Swift), which an app takes by git at the tag of its toolkit. The rest of the native skeleton belongs to the
tauri-app-builder plugin (or `imago-shell` for Imago suite apps).
See [An app in a window of its own](patterns.md#an-app-in-a-window-of-its-own).
Source dependencies may point to the same or earlier levels in the order `src/primitives`, `src/components`,
`src/layout`, `src/assemblies` (see `test/layers.test.ts`). Example apps live in `agents/examples` and the showcase.

The installed package includes [agent instructions](../AGENTS.md), a source-derived catalogue, examples and
[app checks](checks.md). The optional [agent plugin](https://github.com/acaprino/sigrid/tree/main/plugins/sigrid)
is distributed separately.

It knows nothing of any app: no app's name, concepts or product components. The toolkit's source (`src/`) knows no
window API of a desktop shell (its title bar is plain web, and a shell drives it from outside: see
[Toolbar and title bar](#toolbar-and-title-bar)); what is Tauri's lives apart, in `tauri/`. An app builds its product
components on top of it, usually in a package of its own that re-exports what the app needs from here.
MIT licence (`LICENSE`). The third-party code it adapts (all MIT), and the libraries and fonts it rests on with
their licences, are listed in `THIRD_PARTY.md`.

## Use it

For a new project, use the [quick start](../README.md#quick-start). In an existing React 19 app, install the
[release tarball](#use-a-release) with npm. For local toolkit development you can instead build a sibling checkout.

```bash
git clone https://github.com/acaprino/sigrid.git &&
  cd ./sigrid && npm ci && npm run build
```

From the app folder use `npm install ../sigrid` for that local build. Rebuild the toolkit when you change its
sources. Keep the starter's [Tailwind 4 setup](../agents/starter/vite.config.ts) and
[stylesheet](../agents/starter/src/app.css). For a stylesheet in `src/` with app-local dependencies, the imports are

```css
/* design-check-ignore own-class: the app entry imports Tailwind and Sigrid only */
@import "tailwindcss";
@import "@acaprino/sigrid/fonts.css";
@import "@acaprino/sigrid/theme.css";
@source "../node_modules/@acaprino/sigrid/src";
@source not "../node_modules/@acaprino/sigrid/src/internal/motion-impl.tsx";
```

Resolve both `@source` paths relative to the stylesheet, adjusting for hoisted dependencies. Restart the dev server
after an upgrade so Tailwind scans the new classes. Import the app stylesheet in [the entry file](../agents/starter/src/main.tsx)
and apply the saved [theme](#themes) before the first render. Use the same options for the command palette.

### Build only what the app uses

Add `sigrid()` to the app's Vite plugins, after Tailwind's, as the starter does:

```ts
import { sigrid } from '@acaprino/sigrid/vite'

export default defineConfig({ plugins: [react(), tailwind(), sigrid()] })
```

It changes production builds only, and nothing a person sees.

- **The stylesheet.** Tailwind compiles a utility for every class in Sigrid's source and the theme styles every part,
  whether the app has it or not. After the build, the plugin keeps the rules of the classes and parts whose names are
  in the app's bundled JavaScript and HTML. It also drops the flat colours Tailwind repeats for browsers without
  `color-mix()` (older than Chrome 111, Firefox 113 and Safari 16.2) and writes selectors in the form Chromium files
  quickest. The starter's stylesheet goes from 70 KB to 46 KB compressed.
- **The default icons.** An app whose source mounts `<IconProvider pack={…}>` draws nothing with Dreamdiver, so
  Dreamdiver stays out of its bundle (16 KB compressed). Mount the provider at the root, around every part: an icon
  outside it then throws, in development too.

| Option | Use it when |
|---|---|
| `keep: ['card', /^tone-/]` | The app puts a class or a `data-slot` on an element from data it loads, so the name is not in its code. |
| `unused: false` | Every rule must stay, for a page that receives markup the build cannot read. |
| `defaultIcons: true` | A preview tool needs to compare independently scoped packs. In an app keep a single pack at the root. |
| `colorMix: false` | The app must keep Tailwind's flat colours for a browser without `color-mix()`. |
| `selectors: false` | A tool that reads the built CSS needs Tailwind's own selectors. |

`optimizeCss` and `usedIn`, from the same entry, do the stylesheet's part for another bundler. `dist/styles.css`, for
a page that compiles no Tailwind, already has the colours and the selectors done, with every part's rules.

On a phone, give the page `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`
and put `AppShell` in it as it is: the frame is as tall as what is seen and keeps clear of the notch and the gesture
bar by itself, so no `h-dvh`, `h-screen` or `100vh` goes around it (`docs/mobile.md`, «Heights and orientation»).

To depend on a published version instead of a checkout, see [Use a release](#use-a-release) below. To start a new
app with all of this already in place, see `sigrid-new` in [For coding agents](#for-coding-agents).

Use React 19 (`^19.0.0`). Components take `ref` as a prop and use `inert`. Import parts from
[their public entries](#what-it-exports). When migrating from `@acaprino/toolkit`, update the dependency,
TypeScript and stylesheet imports and Tailwind source paths together.

## What the toolkit rests on

1. **Behaviour: one headless library.** **Ark UI** (`@ark-ui/react`, pinned to 5.39.3), imported component by component,
   carries state, keyboard navigation, focus management and ARIA across all primitives and components: dialog, sheet (drawer),
   select, popover, menu, tooltip, checkbox, radio group, toggle group, field, collapsible, notices, date picker, tags input,
   file upload, combobox, pin input, slider, switch, tabs, tree and avatar; `Collapsible`, `Field` and `PopoverPrimitive` are re-exported
   so an app composes them with the toolkit's single copy. `Toolbar` uses native WAI-ARIA roving tabindex.
2. **Form: Sigrid's theme engine and tokens**: Tailwind classes over the density, shape, elevation and OKLCH colour
   scales of every primitive in `src/primitives/`.
3. **Motion on the registry tokens**: short tactile tweens (`90`, `140`, `190`, `280`, `340` ms with custom role-based
   cubic-beziers — entering decelerates, leaving accelerates, moving eases — plus `calm`, `lively` and opt-in `bouncy` springs), every movement named in one
   registry (`src/internal/motion-registry.ts`), enabled app-wide with `<MotionProvider animated={true}>` or per control with the `animated` prop, never
   with system reduced motion. A gesture or visible state change can trigger feedback. Core entries load the
   `motion` engine lazily. The separate `@acaprino/sigrid/motion` entry exposes the [33 optional primitives](motion.md#full-motion-primitives-kit-acaprinosigridmotion).
4. **Colours: the theme engine** (`src/theme-engine.ts`, `src/theme-catalog.ts`, `src/themes.ts`, `src/colors.ts`):
   every colour is computed from the chosen theme and scheme and written as tokens on the root (`applyTheme`); the
   first paint's palettes are in `src/styles/theme.css`. No hard-coded colours anywhere else. In dark the backgrounds
   follow the theme's dark parameters (`ThemeDef.dark`), which the engine turns into
   the whole ladder: `depth` is how dark the page is and how far below it the sidebar sits (`deep` — the default — a near-black page,
   `standard` anthracite, `soft` a lighter charcoal closer to its sheets), and `tint`
   is `theme` (the default, taking the hue of the theme's grays at low chroma when the theme has chroma) or `neutral` (pure grays). Every contrast threshold holds on all six; `themeDark`
   reads a saved value. A curated palette (`surfaces`, and so `colorPalette`) keeps its own backgrounds. A palette can be made
   from one colour (`src/color-palette.ts`): `colorPalette` takes the brand colour, an optional colour-wheel `harmony`
   (`COLOR_HARMONIES`: `monochromatic`, `complementary`, `analogous`, `tetradic`), an optional custom `spot` colour
   (`#rrggbb` or `null`, tokens `spot`, `spot-foreground`, `spot-soft`, `spot-ink`), an optional `sidebar` style
   (`tenue`, `piena`, `scura`) and an optional `ground` tint (`null`/`'neutral'` for pure grays or `#rrggbb`, a breath of
   chroma at most, lower for warm hues in dark so that the page never reads as brown);
   `colorPalette`'s `accentAt: 'scheme'` takes only the hue of the colour given and puts it where each scheme reads it
   best (one colour per app, a suite that reads alike). Primary interactive controls (`primary`, `accent-mark`, `accent`,
   `ring`) and selection (`selected*`) follow the palette, including reds and oranges. The palette can set the button
   fill separately. The engine adjusts contrast within the chosen hue. The `destructive` role is independent.
   The `spot*` tokens derive from the harmony spot (`H + 180°` in comp/tetradic, `H − 30°` in
   analogous, `H` in mono), `--color-place-mark` (the bar of the current place in `NavItem` and `ItemRow`, the line under the
   current `ToolbarTab` and `DocumentTab`, and the count of the current place) takes the spot so that every screen with a
   navigation shows the harmony, and `--color-harmony-1..4` expose 3:1 contrast-solved role marks consumed by `LookPanel`,
   `ColorMatch` and categorical charts (`Chart` adds dashes, marker shapes and bar/slice textures in mono and comp for
   WCAG 1.4.1, while `Heatmap` stays a single-hue intensity scale). `TONE_PRESETS` (`calm`, `balanced`, `vivid`) scale
   vividness/lightness across accents and spot without changing hues, and `ThemePick` accepts `harmony`, `sidebar` and
   `ground` overrides uniformly across presets, palettes and saved preferences. `harmonyColors` returns the 1–4
   representative wheel colours, `spotFor` computes a harmony's derived spot (`Badge`, `Dot` and `Text` draw it with
   `tone="spot"`), and `ColorMatch` lets a user configure theme colour, harmony, spot, sidebar, surface tint and tone.
   `src/harmony.ts` also exports `pageTint` (bringing any base colour to a very light tint) and `accentSuggestions(base)`
   (proposing ranked OKLCH accents at their original wheel angles). A theme can also be written by
   names (`src/hues.ts`): the eighteen free colours are the tints (`HUE_NAMES`, from `red` to `burgundy`), and
   `namedTheme({ id, label, accent: 'blue' })` is a theme definition with that colour as its accent on the tint's own
   gray (`ground` takes another tint or `gray`, `second` another tint for the selection). Each tint also has a scale
   of twelve steps by the roles of the 12-step palettes, in the three tones and a scheme:
   `hueScale('blue', 'vivid', 'light')` gives the steps and the label that reads on the fill, `grayScale` the gray of
   a tint. A scale is for a board, a chart or a picker: the engine does not read its roles from it, and its steps are
   not classes. The corners are `ThemeDef.shape`:
   `soft` (4/6/10px) is the Base default. Other choices are `square` (0/0/0), `sharp` (2/4/6px) and
   `round` (6/10/14px). A theme can supply `radii`. Clear inherited radii when switching to a named shape.
   A theme can request `keys: 'boxed'` to draw 20px key caps with a hairline (R5). The resting field
   hairline (`surfaces.<scheme>.input`) holds 1.65:1 on paper and raised surfaces. With `controls: 'strong'`
   it shares the 3:1 floor of `control-edge`, including on selected rows. Checkboxes, radios, switches
   and sliders always use that stronger boundary. `Badge tone` (`success`, `warning`,
   `danger`, `info`) draws a status as a label with a 6px dot. The option `tabs: 'bold'` marks the
   chosen view of a bar and the chosen item of a segment by weight 700 and the accent (a square line that grows from
   its middle; a track whose chosen item has an accent tint and border), `statusStrip: 'tall'` makes the status strip
   of `AppShell` 40px, `attention: 'laser'` draws the one pass of light of `Attention` as a thin incandescent line
   with a tight glow in place of the soft sheen (`data-attention="laser"`, Neo-Tokyo's), and `applyFont(el, 'system')` sets the system's own font (Segoe UI on Windows, with its 700 and
   the system's monospace). A curated palette can also state
   its muted text (`surfaces.<scheme>.mute`, held at 4.5:1 by the engine), and a `ToolbarButton variant="quiet"` is
   an outline with the muted ink that keeps its hairline under strong control borders. By default `material` is `'glass'`
   (pass `material: 'solid'` for an opaque window). It lets the window's own material (Windows' acrylic behind a transparent window, which the host
   gives) show through the ground of the page and of the frame, as thin as the engine measures its text allows; the
   work area and what opens over the page stay opaque unless the palette states its glass (`surfaces.<scheme>.glass`: the
   `ground`, `sheet` and `float` as `#rrggbbaa`, each kept as stated or raised in opacity where its text needs it). Window glass adds no backdrop filter.
   Forced colours or a request for reduced transparency restore opaque fills (`docs/component-inventory.md`). In light a theme stands on the catalogue's ladder (a gray page with the sidebar a clear step below it) unless it
   asks for the bright one (`ThemeDef.light: 'bright'`): the ground of a colour palette (`colorPalette`), a near-white page,
   the sidebar a small step under it and white sheets. The baseline (`BASE_THEME`) is on the bright ladder, so an app's
   first paint and its own colour theme share their surfaces.

### Component glass

Open **Customize → Surfaces**, choose the region, then set **Material**. In **Palettes & OKLCH Generator**,
choose a component above the two previews. **Try on** carries the adjustments into the target theme.
The **Window glass** switch controls the host window independently.

| Material | Component prop | Appearance |
|---|---|---|
| Solid | `tint="classic"` | Opt out of the region tint and finish |
| Clear | `tint="glass"` | Keep details visible behind a translucent pane with a fine rim |
| Blur | `tint="blur"` | Diffuse the background without adding grain |
| Frosted | `tint="frosted"` | Stronger diffusion with a fine grain and a soft rim |

Omit `tint` to follow the theme. A local tint replaces the whole regional setting. Combine a finish with
a palette role, shade, grade or saturation when the surface should also carry a colour.

```ts
const look = extendTheme('ashfall', {
  palette: 'cathedral-pine',
  tints: { sidebar: 'glass', menu: 'blur', card: 'frosted' },
})
```

For example, the card below keeps a primary tint while the dialog blurs what is behind it.

```tsx
<>
  <Card tint={{ role: 'primary', material: 'frosted' }}>…</Card>
  <Dialog open={open} onOpenChange={setOpen} title="Details" tint="blur">…</Dialog>
</>
```

Regions cover `sidebar`, `titleBar`, `toolbar`, `menu`, `statusBar` and raised `card` surfaces.
Panels, sheets, inspectors and dialogs also accept a local finish. For controls over media, use
`<Button glass="clear">`, `glass="blur"` or `glass="frosted"`. Existing `glass`, `glass="dark"` and
`glass="light"` keep their media treatments. A uniform backdrop shows little diffusion. Check the
surface against the actual content behind it. The toolkit falls back to solid fills with forced
colours, reduced transparency or missing backdrop support.

## Credits

Sigrid's chart reference lines and pointer guide draw on [Apache ECharts](https://echarts.apache.org/en/index.html).
Sigrid renders the charts with [Recharts](https://recharts.org/).

The [component provenance register](component-provenance.md) links each documented design influence or
adaptation to its original source and Sigrid implementation. The [third-party notices](../THIRD_PARTY.md) record
versions and licences.

## Font System

The OS-hinted system interface font (`SYSTEM_FONT`: `Segoe UI Variable Text` / `Segoe UI` on Windows, `SF Pro` on macOS/iOS, native UI sans on Linux/Android) is the Base interface default — see [Native-First GUI Craft](../DESIGN.md#native-first-gui-craft-owners-rule-of-2026-12-31). Body text starts at 400 with `0em` tracking (`<= 16px`), buttons at 500 and titles at 600; code uses the native monospace stack (`Cascadia Mono`, `SFMono-Regular`, `Menlo`, `Consolas`).
The [role table](#typographic-roles-and-type-scales) describes how themes change that hierarchy. `Prose` uses the interface face at 16px with 28px line spacing.
`styles.css` also includes 17 bundled OFL faces (`BUNDLED_FONT_IDS`): `plex` (IBM Plex Sans, TrueType-hinted), `plex-mono` (IBM Plex Mono, TrueType-hinted), `instrument` (Instrument Sans), `inter`, `lexend`, `atkinson` (Atkinson Hyperlegible Next), `nunito`, `figtree`, `archivo`, `source` (Source Sans 3), `serif` (Source Serif 4),
`exo` (Exo 2), `chakra` (Chakra Petch), `mono` (JetBrains Mono), `jakarta` (Plus Jakarta Sans), `geist` and
`geist-mono`. When compiling Tailwind, import
`@acaprino/sigrid/fonts.css` alongside the theme stylesheet to load optional OFL faces locally; browsers download a `.woff2`
only when a face is rendered (apps using `SYSTEM_FONT` download zero web-font bytes). For dense 96 DPI desktop apps that need one identical cross-platform font, prefer TrueType-hinted `plex` over unhinted variable faces.

`applyFont(el, 'system')` selects the OS-hinted platform font (`DEFAULT_FONT`); `applyFont(el, 'plex')` selects bundled TrueType-hinted IBM Plex Sans; `applyFont(el, 'lexend')` selects Lexend.
`applyFont(el, 'plex', { iconStroke: 2 })` pairs the face with a 2.0 stroke on the 24px icon grid (scaling optically with icon size).
The stroke applies within that scope and survives theme changes. Omit `iconStroke` to keep the stroke each icon set was drawn with ([Icons as their set drew them](../DESIGN.md#icons-drawn-for-their-size)): Sigrid has no default stroke of its own.
`applyFont(el, DEFAULT_FONT)` clears that scope's override. `applyHeadingFont(el, 'serif', 600)` sets bundled
Source Serif 4 as the title face and weight (plus optional `stretch`, e.g. `'108%'` for variable-width `archivo`) for that scope. A last argument `{ displayOnly: true }` limits it to `Heading size="display"`.
`applyNumericFont(el, 'archivo', { stretch: '108%' })` sets a dedicated tabular face for numeric figures (`Metric`, `Count`, `ProgressRing`, numeric `TableCell`, `Text numeric`, `Chart`, `ItemRow` numeric facts/meta, `DayStrip` notes and `font-numeric`) without affecting prose (`--font-sans`) or code (`--font-mono`). Load any face outside `BUNDLED_FONT_IDS` locally.
Passing `null` to `applyHeadingFont` or `applyNumericFont` restores the inherited role. See **Foundations → Typography** in the showcase.

### Typographic roles and type scales

In an app, choose the semantic part first. Use `Heading size` for visual rank and `level` for
the document outline. Use `Text` for prose and metadata, `Text numeric` for a value aligned
with other values and a code component for source. A title can be visually small and still be the
page heading. Check long translated strings, enlarged text, truncation and the coarse-pointer sizes.
Keep names, units and consequences readable without hover.

The toolkit implements each role through a utility. The values below are Base fallbacks.
The theme can set size, line height, tracking, weight and case through its type scale.

| Role | Utility | Used by | Unset |
|---|---|---|---|
| Display | `type-display` | `Heading size="display"`, `Metric size="lg"`, `ProgressRing size="lg"` | 40px, 600, tight |
| Title | `type-title` | `Heading size="page"`, `PageHead`, `NavPages`, `FocusCard` | 24px, titles' weight |
| Heading | `type-heading` | `Heading size="section"`, `Wizard`, `AuthForm` | 20px, titles' weight |
| Subheading | `type-subheading` | `Heading size="card"`, a level-2 `Section`, a prominent `ItemGroup` | 18px, titles' weight |
| Headline | `type-headline` | `Heading size="small"`, dialog, sheet and popover titles, `Empty`, a collapsed `PageHead` | 16px/20px, titles' weight |
| Card | `type-card` | `Card` title | 16px, at least 600 |
| Panel | `type-panel` | `Panel` title | 14px/20px, titles' weight |
| Figure | `type-figure` | `Metric size="md"` | 24px, 600 |
| Label | `type-label` | `Heading size="label"`, the overline over a group (menus, sidebar, `FieldGroup`) | 12px, 600, capitals |
| Button | `type-button` | `Button` and every control drawn with its variants | 14px, 500 |
| Table head | `type-table-head` | `TableHead`, the heading of a column | 12px, 500 |

Unset, a role falls back to the Sigrid scale (`--text-*`) and the titles' weight (`applyHeadingFont`). A theme
retunes them with `typeScale`. Choose `default`, [`desktop`](#desktop-text-rendering) (compact controls for a fine pointer),
`dense` (13px card titles),
`editorial` (titles at 600 and -0.02em), `telemetry` (tracked capital titles, 12px labels), `expressive` (22/19/17/16px page, section, card and small titles,
with weight 700 for page and section) and `swiss` (titles at 400 from 18px up, card and dialog titles at 500, tracking
and line height that tighten as a title grows, 13px buttons, 12px spaced labels, figures at 400). Meridian uses
`swiss` with System body + Geist at 400 for titles. Velina uses the same scale with hinted IBM Plex Sans body, Instrument Sans at 400 for titles and IBM Plex Mono for amounts.

#### Desktop text rendering

The `desktop` scale uses 13px text on an 18px line, 12px supporting labels and 14px card titles at
the default root size with a fine pointer. The sizes are relative to the root. When text grows, the
controls keep room for a line. Touch keeps the regular touch scale.

Office Pro, Ashfall and Andante request `look.textSmoothing: 'grayscale'` to reduce coloured edges
on low-density desktops. It is a rendering hint for workspace panes and solid bars with a fine pointer
below 1.5dppx. The browser and OS determine the pixels. Forced colours and touch retain the host's
rendering. To keep the host default throughout, set `look: { textSmoothing: 'auto' }` in `extendTheme`.
Compare at native size, 100% and 200% text, with the same font and icon pack in both schemes.

#### Reading and copying text

- Keep page, section, card and small headings in descending visual order within a hierarchy.
  The outline still follows the document. Use natural case and let the theme apply capitals and tracking.
  Give a long title room to wrap. A filename or ID can break inside the word, except in a table cell,
  where the column keeps its longest word and the table scrolls. At three lines,
  `Heading` uses at least 1.4 line height. One or two lines keep the theme’s compact spacing.
- When a theme selects `instrument` (Instrument Sans), which has a narrow 0.2em space, the toolkit adds `0.04em` of `word-spacing` to its text and titles (`[data-font="instrument"]`). Native system and other faces keep their own metrics.
- Put long passages in `Prose` inside `ReadingLayout` or `Column width="prose"`. Check the rendered
  measure with the chosen face, aiming for about 60–75 characters per line where space permits.
  Use `Text mono` for paths and IDs and `Text numeric` for changing figures. Check equal-length
  values with different digits after the fonts load. Set the document language and direction.
  Isolate mixed-direction names and numbers when needed and verify the order of digits and units.
  Use the locale’s punctuation in prose. Preserve literal characters in paths and code.
- Use `Text truncate` or `Heading truncate` for secondary text when one line is necessary.
  A clipped standalone value expands in place on tap or keyboard focus. A heading and its icon
  share one focus target. Leaving the value folds it back up. When pressing the next action,
  the row stays open until release so the action stays under the pointer. A value that fits
  adds no Tab stop. Keep the original value as the children. A custom `title` is a supplementary
  hint only. A control owns its label’s interaction and exposes any important missing text in
  the destination or an accessible detail view. If the same row changes between text and a
  link, check keyboard access in both states without reloading.
- Content, including inspector text, is selectable on the web and in native hosts. Controls,
  navigation bars and window drag regions keep their gestures. Use `Text selectable`,
  `Column selectable` or a selectable `DescriptionList` value to enable copying in a protected
  region. Reserve `selectable={false}` for a local gesture conflict.
- Verify with a long translation and an unbroken filename, a narrow pane, 200% text,
  touch and keyboard, both schemes and RTL. Check that the selected face supplies the actual
  weights and styles. Check contrast and underline legibility on the rendered surface.
  Keep input text at least 16px with a coarse pointer at default zoom and allow pinch zoom.
  See [browser checks](checks.md) for what the audit can measure.

### What the base sets and what a theme may set

The base is one model, and every part is drawn with it. A theme changes it through variables and dials, never
through a rule on a part:

| What | The base | How a theme sets its own |
|---|---|---|
| Text sizes | `--text-2xs` to `--text-4xl` (12, 13, 14, 16, 18, 20, 24, 30, 40px), each with its line and tracking | Shared token scale. The theme can change which sizes roles use. Coarse pointers increase reading and field sizes. |
| Typographic roles | the table above, `--type-<role>-size`, `-leading`, `-tracking`, `-weight`, `-case` | `typeScale` |
| Faces | `--font-sans`, `--font-heading` and its weight, `--font-numeric`, `--font-mono` | `font`, `heading`, `numeric`, `monoFont` of the preset |
| Space between things | 4, 8, 12, 16, 24, 32px (`gap` of `Column`, `Cluster`, `Grid`) | not a theme's |
| Room inside surfaces | `--card-pad` 16px, `--card-gap` 12px, `--page-pad` and `--page-gap` 24px, `--sidebar-pad` and `--sidebar-gap` 12px, `--nav-icon-gap` 8px, `--panel-pad` 16px | `room`; every value a step of the space scale |
| Measures of a control | `--control-md/sm/xs` 36/32/28px, `--pad-md/sm/xs` 16/12/10px, `--row-height` 40px, `--row-pad` 10px | `density` (a preset or `densityWith`) |
| Corners | `--radius-sm/md/lg` 4/6/10px | `shape` or `radii` |
| Depth | `--shadow-xs` to `--shadow-float` | `elevation` |

A form a theme needs and the base lacks is a new variable of the role or of the room, with the base's value as its
fallback. The variable is then set by a dial.

Some text belongs to one part and is none of the roles. A type scale reaches it through variables of that part, and
unset the part keeps its own text:

| Variables | What they set | Set by |
|---|---|---|
| `--type-bar-size`, `-leading`, `-weight`, `-tracking` | the title of a collapsed `PageHead` | `expressive` |
| `--type-page-description-size`, `-leading` | the line under the title of a `PageHead` | `expressive` |
| `--type-card-section-weight` | the title of a `Card variant="section"` | `expressive` |
| `--type-ring-size`, `-weight`, `-tracking`, `-ink` | the figure inside a `ProgressRing size="md"` | `expressive` |
| `--type-ring-lg-size`, `-leading`, `-tracking` and `--type-ring-caption-size`, `-weight`, `-leading` | the figure and the words inside a `ProgressRing size="lg"` | `expressive` |
| `--type-row-figure-size`, `-weight`, `-leading`, `-tracking`, `--type-row-figure-total-size` | the figure of an `ItemRow` and its total | `expressive` |
| `--type-row-figure-title-size`, `-weight`, `-leading`, `-tracking` | the title of a row with a figure, in a section card | `expressive` |
| `--type-heading-family` | the face of `Heading size="label"` | `telemetry` |
| `--type-control-family`, `-weight`, `-tracking`, `-case` | the words of a `Button` (not `link` or `inline`) | `telemetry` |
| `--type-readout-family`, `-tracking`, `-case` | a status bar, a `Badge`, a `Kbd`, the label of a `Metric` | `telemetry` |

No text of the toolkit is under 12px (R7): the words of the tabs at the foot and of a strip of days under `tactile`
chrome are `--text-2xs`.

## Themes

A Sigrid **Theme** (`ThemePreset` in `src/theme-presets.ts`) is a pure declarative bundle over Sigrid's base engine:
look-and-feel dials (`elevation`, `room`, `typeScale`, `chrome`, `charts`, `navMark`, `navCounts`, [`rowActions` and `summaryWhen`](#row-actions-and-summaries), corners, surfaces, controls, keys, tabs,
statusStrip, attention, the colours of code `syntax`), default OKLCH palette seed and curated palette presets (`palettes`), typography, density, icon pack,
sound pack and motion feel. A theme carries no navigation frame: that is the app's own (`FrameDef`). Zero CSS rules or core components
branch on a theme's name — every theme is natively reproducible with `colorPalette`, `applyTheme`, `applyDensity`,
`applyFont`, `applyMotionFeel` and `AppShell`. Any app can choose one of the built-in themes (`THEME_PRESETS`),
override only its brand colour with `extendTheme`, or define a brand-new generic theme with `defineTheme`.

| Theme | Character | Surfaces | Edges | Controls and corners | Card | Font, icons, sounds |
|---|---|---|---|---|---|---|
| `dreamdiver` (Dreamdiver) | Native desktop suite | Slate-tinted ground under a rounded work sheet (`frame="sheet"`) | Machined bevels, layered shadows, bold top tabs, boxed keys | 32px, 4/6/10px | 12px inside, 16px title | System font, `DREAMDIVER_ICONS`, `precision` |
| `neotokyo` (Neo-Tokyo) | Industrial telemetry HUD | Matte ice-titanium in light; deep obsidian-carbon in dark | Divider controls, 45° card chamfers, anodized top rim, zero card shadows, boxed keys | 32px, 0/2/2px | 12px inside, 14px title | IBM Plex Sans + Chakra Petch + JetBrains Mono, `COOLICONS` (sharp), `telemetry` |
| `margin` (Margin) | High-density square workstation | Warm paper gutters under white panes in light; true black under near-black panes with warm ink in dark | Strong control borders; flat modular docked panes with 1px hairlines and 4px gutters | 26px, 22px rows, 0px square | 8px inside, 13px title | IBM Plex Sans + IBM Plex Mono figures, `CARBON_ICONS`, `mechanical` |
| `kinetic` (Kinetic) | Sports nutrition and wellness | Cool near-white under white cards; charcoal under lighter cards | Divider controls, top hairline + soft drop on cards, graphite selection | 44px, 11px buttons, pill chips, 18px cards | 16px inside, 17px title | Nunito text and titles, Figtree figures, `expressive` scale, `PHOSPHOR_ICONS`, `chrono` |
| `ashfall` (Ashfall) | Crisp native workspace | Pure white canvas / defined cool-gray sidebar (`#eef1f5`); monotonic charcoal ladder in dark | Crisp `~1.45:1` 1px hairlines, bordered panel search, calm R1 selection tint | 36px (or 32px compact), 6/8/10px | 24px inside, 16px title | System font, `LUCIDE_ICONS` (its own `2` stroke), `felt` |
| `meridian` (Meridian) | Cool compact workspace | Cool porcelain and graphite | Soft elevation, crisp 1.41:1 dividers | 36px, 5/8/12px | 16px inside, 16px title at 500 | System body + Geist 400 titles (`swiss`) + Geist Mono figures, `REMIX_ICONS`, `precision` |
| `brera` (Brera) | Boardroom report console | Ivory paper under warm white cards; midnight navy in dark | Navy tinted title and status bars, bold tabs, flat ruled cards, quiet controls, plain keys | 36px, 2/3/4px | 24px inside, serif title | IBM Plex Sans body + Source Serif 4 titles and display figures, `TABLER_ICONS`, `editorial` |
| `andante` (Andante) | Daily planner | White page and near-white navigation in light mode, charcoal and graphite in dark mode | Flat controls, fine 1.35:1 dividers and round checkboxes | 36px, 4/6/10px | 16px inside | System font, `TABLER_ICONS`, `felt` |
| `velina` (Velina) | Daily registers and studio billing | White on warm paper, warm graphite in dark mode | Crisp 1.43:1 hairlines, plain keys, one malachite accent | 36px, 4/8/12px | 24px inside, 16px title at 500 | IBM Plex Sans body + Instrument Sans titles (`swiss`) + IBM Plex Mono figures and code, `LUCIDE_ICONS`, `felt` |
| `office-pro` (Office Pro) | Document and operations tools | Pale neutral navigation, white editor, graphite layers in dark mode | Hairlines, soft fields and underlined sections | 32px, 28px rows, 4/6/8px | 12px inside, 14px title | Inter, `OMAKASE_ICONS`, `precision` |
| `lume` (Lume) | Mobile controls and settings | White groups on cool grey, five levels from black to graphite in dark mode | Flat switches, crisp 1.34–1.50:1 dividers and pill buttons | 44px, 8/12/18px | 16px inside | System font (`expressive`), `LUCIDE_ICONS`, `felt` |

In [Distinta](../showcase/velina-demo.tsx), the 24px page title and 12px uppercase group label share a family.
The balance uses the 40px display role and stays still when a payment changes it. `extendTheme('velina', { color: '#304bc2' })`
switches to the Lapis seed while preserving that hierarchy and the app’s frame.

Andante keeps the same quiet rhythm across all eight palettes. Older projects using `corallo` open as `andante`.
The default Lava Red palette starts from `#dc4c3e`. Its primary action uses `#d33322` in light mode and `#d04348`
in dark mode. Use `extendTheme('andante', { color: '#297abc' })` for the Capri Blue accent.
The optional `look.radii.checkbox` sets the checkbox corner in pixels independently of the other controls.
Use `9999` for a circle. When omitted, the checkbox uses `sm` or a circle under tactile chrome.

Choose a global palette by its stable ID. For example, `extendTheme('andante', { palette: 'nitro-orange' })`
uses Nitro Orange with Andante's typography and controls. Display `palettePresetById(id).label`
in menus. Previously saved IDs still work, including `royal-blue` for Voltage Blue and `sigrid-teal` for Tidal Teal.

In the Themes showcase, open **Customize**. **Colours** groups the theme's colours and global palettes in
one menu. **Surfaces** adjusts one region at a time. **Icons & sound → Icon set** previews any of the
15 official packs. The selected family determines which **Icon style**, **Icon corners**, **Optical grid**
and live rendering parameters (**Stroke weight**, **Terminals**, **Corner joins**, **Secondary tone**,
**Secondary opacity**) appear. A choice applies to
both sides of a comparison and follows **Open full window**. Choose the set marked **Default** to restore each
theme's own icons while keeping the palette. **Copy code** includes the selected pack, its import and any
active `IconSettings` (`extendTheme` `iconSettings` and `<IconProvider>` props).
In an app, pass that pack and its optional parameters to one `IconProvider` at the root.

The gallery shows the exact seed and companion separately from contrast-adjusted controls. Nitro Orange
uses `#ff6a00` with graphite for sport and nutrition. Kinetic starts with this palette. Cosmic Latte puts
an Espresso `#4a3528` action on `#fff8e7` paper. A palette may specify `primaryFill` for labelled actions.
The engine verifies the foreground in the resting, hover and pressed states. A different brand seed clears this preference.

For a three-colour palette, try `paletteDef('citrus')` or `extendTheme('ashfall', { palette: 'mulberry' })`.
The gallery strip shows the seed, the companion that tints the surfaces, and the spot colour used for
emphasis. Select a swatch to inspect the original hex value. The spot stays fixed when you change the
wheel harmony. Pass `spot: null` to use the primary for both roles.

A curated seed is deep enough for a white label, so the solid button and the marks share one colour on a light page.
Citrus and Nitro Orange are the two luminous exceptions: their button keeps the bright fill with a dark label and
their marks are darker. In dark, a seed close to black (Velvet Black, Mulberry, Cosmic Latte) turns its button into
a light sheet with a dark label.

| Palette | ID | Seed | Companion | Spot |
|---|---|---|---|---|
| Citrus | `citrus` | `#E4FD97` | Carbon `#111114` | `#FF3927` |
| Mulberry | `mulberry` | `#32292F` | Blackcurrant `#2A1F28` | `#B24866` |
| Night Swim | `night-swim` | `#16748E` | Abyss `#071A3A` | `#D87658` |
| Etna | `etna` | `#A8462C` | Basalt `#29242A` | `#D99E4D` |
| Blacklight | `blacklight` | `#6337C8` | Optic White `#EDEAFF` | `#B0CB67` |
| Salt Flats | `salt-flats` | `#A25A55` | Chalk `#FFF2DE` | `#157079` |
| Cathedral Pine | `cathedral-pine` | `#155343` | Limestone `#DDDCCA` | `#B89B51` |
| Pink Noise | `pink-noise` | `#B9276F` | Plum Ink `#2C1037` | `#46987E` |
| Blue Hour | `blue-hour` | `#375C8C` | Silver Mist `#D4E0ED` | `#C67F4D` |
| Saffron | `saffron` | `#A56D0F` | Indigo Ink `#1E2146` | `#4256A6` |
| Amarena | `amarena` | `#920F38` | Vanilla `#FFEBCA` | `#92B074` |
| Aurora | `aurora` | `#0C794F` | Polar Night `#082731` | `#7F5BB6` |

A theme carries no frame. The window around the app is the app's own `FrameDef` (`src/frame.ts`), given to
`ThemeShell` and the same under every theme. It chooses:
`top` (`'bar'`, `'unified'`, `'none'`, `'menu'` or `'app-menu'`),
`nav` (`'sidebar'`, `'rail'`, `'rail-sidebar'`, `'tabs'`, `'drawer'`, `'keys'`, `'dock'`, `'strip'` or `'switcher'`),
`bar` (`'low'`, `'regular'` or `'tall'`), `searchBar` (`'inset'` or `'icon'`), `window` (`'square'`, `'soft'` 8px or
`'round'` 14px, never rounder than the theme's corners: square under a square theme) and `foot` (`'none'`,
`'status'`, `'keys'`, or `'both'`). An app starts from a named frame (`FRAME_PRESETS`) and changes any field with
`extendFrame`, then passes the result to `<ThemeShell frame={…}>`.

In the [starter](../agents/starter/src/look.ts) the theme and scheme options are defined together.

```ts
import { extendTheme } from '@acaprino/sigrid'

export const THEME = extendTheme('ashfall', {
  id: 'my-app',
  label: 'My app',
  // design-check-ignore-next-line color-value: the app's brand seed
  color: '#00857a',
})
export const LOOK = { theme: THEME, storageKey: 'my-app.scheme' }
```

Call `applyKeptScheme(LOOK)` in the entry file and `useSchemeCommands(LOOK)` inside `CommandsProvider`.
Both come from `@acaprino/sigrid/assemblies`. They apply the preset's palette, geometry, fonts, density and
motion feel. Use `look: { shape: 'round', radii: undefined }` in `extendTheme` to replace custom preset radii
with a base shape.

The [app root](../agents/starter/src/App.tsx) connects the remaining choices.

- `THEME.iconPack` is an ID. Use `npm exec --no -- sigrid-catalog --packs` to find the matching pack object.
  Pass the matching pack to `IconProvider`. Ashfall uses `LUCIDE_ICONS` from `@acaprino/sigrid/icons-lucide`,
  Meridian uses `REMIX_ICONS` from `@acaprino/sigrid/icons-remix` and Kinetic uses `PHOSPHOR_ICONS` from `@acaprino/sigrid/icons-phosphor`.
  Andante uses `TABLER_ICONS` from `@acaprino/sigrid/icons-tabler`.
- Pass `pack={THEME.soundPack ?? undefined}` to both `InteractionSound` and `SoundSettings`.
  Keep the person's motion and sound choices across visits.
- `ThemeShell` takes the app's `frame` and never reads the theme. The starter explicitly composes
  `AppShell` regions. Review the icon import when changing presets.

### Row actions and summaries

The theme can set three independent presentation defaults (including action buttons). A user preference (`ActionDisplayProvider` /
`useKeptActionDisplay`) takes priority over the theme default for `actionDisplay`, and a local component prop takes
priority over both. A theme change keeps the same fields, values and open panels. The app supplies any extra content.
See [Summaries and secondary actions](patterns.md#summaries-and-secondary-actions) for placement.

| Theme setting | Base and other presets | Built-in override | Local / user choice |
| --- | --- | --- | --- |
| `look.rowActions` | `'visible'` | Ashfall and Office Pro use `'contextual'` | `contextualActions={true}` or `contextualActions={false}` |
| `look.summaryWhen` | `'always'` | Meridian and Office Pro use `'closed'` | `summaryWhen="closed"` or `summaryWhen="always"` |
| `look.actionDisplay` | `'icons'` | — | `ActionDisplayChoice` / `useKeptActionDisplay` / `ActionDisplayProvider`, or per-button `actionDisplay="icons" \| "both" \| "labels"` |

The first setting applies to custom actions in `NavItem`, `SidebarGroup`, `ItemRow`, `ItemGroup`,
`BoardCard` and `BoardColumn`. Touch, mixed input and forced colours keep commands visible.
Opt in locally with `contextualActions` on `Panel`, `NavPages` alongside Back, `FilterBar`, `Message`,
`CodeBox`, `Dictation`, `Schedule` or a `DataColumn` containing only secondary buttons.
The second applies to summaries supplied to `Disclosure`, `ToolCall` and `ToolCallCard`. The
dedicated `details` slot uses a closed summary by default. Override it inside the slot.
The third applies to `Button` (when passed a semantic `icon` prop alongside text `children`), `CopyButton` (when
`showLabel` is omitted) and `ToolbarButton` (when passed `icon`). Under inherited `'icons'` mode, destructive
(`variant="destructive"`) and `hold` buttons automatically keep their verb (`'both'`) per R3 unless overridden
explicitly on that button with `actionDisplay="icons"`. `ToolRail` defaults to `'icons'` for its vertical icon track.

```tsx
const workspace = extendTheme('ashfall', {
  look: { rowActions: 'visible', summaryWhen: 'closed', actionDisplay: 'both' },
})
applyThemePreset(document.documentElement, workspace, { scheme: 'light' })
```

Keep an individual row command, summary or single button display pinned across every theme and preference.

```tsx
<Column gap="md">
  <ItemList aria-label="Files">
    <ItemRow
      title="Report"
      contextualActions={false}
      actions={<Button variant="ghost" size="xs" icon={<Icon name="check" />} actionDisplay="both">Done</Button>}
    />
  </ItemList>
  <Disclosure label="Delivery" summary={time} summaryWhen="always">{options}</Disclosure>
</Column>
```

Leave inherited props unset. An explicit value such as `contextualActions={false}` overrides the preset.
For a sidebar group with a rail menu the current place is shown by default. Use `currentLabel={false}`
to suppress it.

Compare the same editable report in **Components → Row actions and summaries**
(`?view=components#adaptive-details`) and try live action display switching in **Primitives → Button**
(`?view=primitives#button`).

With `colorPalette`, pass `rowActions`, `summaryWhen` and `actionDisplay` directly. The engine copies
`data-row-actions`, `data-summary-when` and `data-action-display` into secondary windows and clears previous
theme-only values when the theme changes without clobbering a saved user `ActionDisplay` choice. Keep rail search,
count indicators, validation and width thresholds with the component.

### Profiles

A profile is a named position of the sensory dials a theme leaves open: colour vividness tone, motion preset and first
sound volume. `PROFILES` has three: `calm` (soft colours, the `quiet` motion preset, half the default volume),
`balanced` (the theme's own colours, the `calm` motion preset, the default volume) and `vivid` (vivid colours, the
`premium` motion preset, a fuller volume). «Calm» is a setting, not a look, so it pairs with any theme. A theme starts
from the profile matching its tone (`themeProfile(theme)`). Pass `profile` to `extendTheme` or `applyThemePreset` to
override it. Motion and sound stay off until the app or the person turns them on, and the person's own choice always
wins.

With no theme preset the toolkit draws its neutral Base (`BASE_THEME` + `colorPalette`). A theme can also be scoped to
a single preview container: `applyThemePreset(el, 'kinetic', { scheme: 'dark', color })`, and cleared with
`applyThemePreset(el, null)`. `sigrid-look` reads the computed radii of each scope so every theme is verified against
its own geometry. Preview all built-in themes and switch live examples across themes in **Themes**
(`?view=theme-ashfall`, `?view=theme-meridian`, `?view=theme-andante`, `?view=theme-velina`, `?view=theme-lume` or `?view=theme-office-pro`). **Compare** keeps the example, its data and the current
page in sync. Each theme uses its own colours until you choose a shared override in **Customize**.
**Open full window** carries the palette or brand colour, harmony, tone and regional tints into the bench.

In [Atlante](../showcase/meridian-demo.tsx), `applyThemePreset(document.documentElement, 'meridian', { scheme: 'light' })`
sets the workspace. Calling `applyThemePreset(report, 'meridian', { scheme: 'dark' })` on the report sets its local
scheme. The same choice works on other workspaces with `extendTheme('meridian', { color: '#007f82' })`.

### Office Pro

Use Office Pro for a dense desktop tool. `chrome: 'minimal'` distinguishes an open document with a
neutral pill, the current section with an underline and the selected tree row with a tint. Iris is the
default accent. Ink Blue, Pine and Plum change the action colour while the surrounding panes stay neutral.

```tsx
import { extendTheme } from '@acaprino/sigrid'
import { OMAKASE_ICONS } from '@acaprino/sigrid/icons-omakase'

export const THEME = extendTheme('office-pro')
export const ICONS = OMAKASE_ICONS
```

Use these with the [starter](../agents/starter/src/look.ts) scheme setup and its root `IconProvider`.
For a different accent use `extendTheme('office-pro', { palette: 'pine' })`. For the complete default
preset use `OFFICE_PRO_THEME`. The [Workbench](patterns.md#workbench) frame is a separate choice.
Try [Relay](../showcase/office-pro-demo.tsx) with Office Pro and Andante on the same request.

### Lume

Use `LUME_THEME` for the default Azure seed or `extendTheme('lume', { color: '#5856d6' })` for Indigo.
The app chooses its frame and supplies `LUCIDE_ICONS` to `IconProvider`. Lume uses the system font,
44px default controls and 52px rows. It works on every platform supported by Sigrid.

Lume expresses [R4](../DESIGN.md#elevation--depth) with five progressively lighter backgrounds in dark mode.
From the recessed ground up, `paper-2`, `paper`, `raised`, `overlay` and `popover` have distinct lightness.
In light mode fine lines separate the white groups. Shadows distinguish the open sheet and menu.
Changing the brand seed or tone preserves those backgrounds. A ground override replaces the preset surfaces.

Tactile chrome with hairline elevation gives Lume a flat 51 × 31 px switch with a 27 px thumb.
Kinetic pairs tactile chrome with soft elevation for a shaded 46 × 28 px switch. Both use the same
`Switch` primitive. The thumb moves to the opposite end and the checked track follows the accent
unless the app supplies a `color`.

In [Faro](../showcase/lume-demo.tsx), emerald switches show which lamps are on. Drag the dimmer
or use the minus and plus buttons to change brightness by ten percentage points. Turning off the
last lamp takes the display to zero. Turning a lamp back on restores the room’s previous level.

Open **Spegnimento** to set a time in 15-minute steps with a wheel on phones or a menu on desktop.
Choose **Ripeti** to change the days or turn the schedule off. After saving, **Annulla** restores
the previous time and repeat setting. The example simulates three rooms locally until reload.

## Density

Density is data, like the themes (`src/density.ts`). The toolkit ships three presets, `DENSITIES`; `normal` is the
default, a 4px step under `large` (40/36/32px).

| | control heights (md/sm/xs) | side padding (md/sm/xs) | row height | row padding |
|---|---|---|---|---|
| `compact` | 32 / 28 / 24px | 12 / 10 / 8px | 32px | 8px |
| `normal` | 36 / 32 / 28px | 16 / 12 / 10px | 40px | 10px |
| `large` | 40 / 36 / 32px | 18 / 14 / 12px | 48px | 12px |

- `applyDensity(root, density)` takes a preset id or a `DensityDef` (an app's own, or a preset with some measures
  changed: `densityWith('compact', { row: { height: 28 } })`). It writes the measures on the element as `--density-*`
  and the id as `data-density`; `copyTheme` carries both to another document.
- `src/styles/theme.css` turns them into the tokens the primitives read: `--control-md`, `--control-sm`,
  `--control-xs`, `--pad-md`, `--pad-sm`, `--pad-xs`, `--row-height` and `--row-pad` (`h-(--control-md)`,
  `px-(--pad-sm)`, `min-h-(--row-height)`…). Before any script runs they are `normal`.
- Two rules sit above every definition: each measure is brought inside `DENSITY_LIMITS` (a control is never shorter
  than 24px), and with a coarse pointer the row height is at least `--touch-target`, 44px, and every control height at least
  `--touch-control`, 36px, with an area of `--touch-target` to press laid around a control (`.touch-area`); a text field
  is 44px tall (`FIELD_HEIGHT`). A density that asks for more gets more on touch too.
- The room over and under the lines of a row of a list or of settings (`--row-lines-pad`) is the row padding, so a row of
  two lines grows with the density as a row of one does. At `compact` a row takes less room inside: 4px over and under
  its lines, or its padding where that is less, and 8px between its parts in place of 12px (`--row-gap`). With a finger
  the actions at the foot also have 8px around them in place of 12px. The title bar, the status strip and the head of a
  `Panel` keep their height, and rows, fields and press areas their 44px ([heights on a phone](mobile.md#the-toolkit-does-it)).
- `DensityChoice` is the settings control, of the same family as the other look settings; the app stores the choice.

## Motion

Animated transitions run when the app turns motion on (`<MotionProvider animated>`, or a part's own `animated`) and the
system allows them. A movement responds to an action or to a visible change in data. It shows where a thing came from,
where it went, or that a press was felt. See [choosing motion](motion.md#choosing-motion) for the preset matrix and
[transitions by component](motion.md#transitions-by-component) to find the registry name for a control.

- a surface that opens comes from the side of what opened it, and one that closes fades out (a sheet goes back
  towards its edge), with the veil behind it: windows, sheets, menus, popovers, selects, hints, the list of a
  combo box and of the labels, the calendar;
- inside an `AppShell` the sidebar takes its column's or its rail's width at once and the work area slides to its
  place beside it, so the page is laid out once. A `Sidebar` outside a frame eases its width. `NavDock` and `NavStrip`
  keep separate selection marks.
- `Progress`, `ProgressRing`, `ProgressSegments` and compact `Steps` roll the changing number under `progress`.
  `Metric` uses `live` for a rolling delta. In every case the accessible value changes immediately.
- `ToolCallCard`, `ToolCallGroup`, `AgentTrail`, `AgentHandoff` and `CodeBox` share `reveal` for pointer toggles.
  The calendar heading and `SaveStatus` label share `note`.
- what opens in place (a `Disclosure`, and so a `Reasoning` and a `ToolCall`; a group of the sidebar; a branch of
  a `Tree`; the rows of the copies of an `EmailComposer`) glides open and shut, and its arrow turns, after the
  reader's press; opened or closed by the app, it changes at once;
- the `Inspector`, docked, slides in from the edge it stands at (the end, or the start beside the sidebar with
  `inspectorAt="sidebar"`) and out to it, and the page takes the room it leaves; the panel
  of a tab changes immediately unless its keyboard movement has been enabled.
- the hover, press and selection of a `Sidebar`, a `Rail`, a `Drawer` or a `NavList` change at once on the row
  itself, with nothing gliding or sliding between rows; the hover background of an `ItemList` follows the pointer
  from row to row, and `HoverFollow` gives the same to a list whose rows are the app's own (it gets the element that holds them
  and a selector of a row);
- a folded decision of a `DecisionInbox` and the answers of a waiting step of an `AgentTrail` reveal in place when the
  person opens them, and a `SpeedDial` closes with one short fade;
- `Dock` and `Terminal` give Dockview's and xterm's own transitions the registry's times, and none with motion off;
- one pass of light crosses a part when something new arrives there (`Attention trigger={…}`, in the `Rich` preset): around
  one control, or over the `Toolbar`, row or `Card` it is drawn in. It plays once per change of `trigger`, never loops and
  takes its form from the theme (`attention: 'sheen' | 'laser'`); a still `Dot`, `Count` or `Badge` stays beside it;
- the pill under a tab or a choice, the thumb of a switch (calm by default, or elastic `--motion-spring-bouncy` with opt-in `Switch bouncy` in `Rich` when `effects.bounce` is enabled), the mark of a check, a button under the finger (plus opt-in `Button morph` busy-to-success morph, `Button hold` progressive fill, `Button pop` radial toggle burst, `CopyButton confirmFill`, `SlideToConfirm` snap-back, `PinInput`/`FormField errorKey` reject shake, `SpeedDial` staggered fan-out, and `origin` container-expand on `Dialog`/`SheetContent`/`NavPages`), the
  notices, a card of a deck thrown or let go, the things of a graph;
- the fill, the border and the text of a control ease to the state under the pointer.

How it moves is the app's to choose, once for the whole page, as the theme is:

```tsx
import { MotionProvider, applyMotionFeel } from '@acaprino/sigrid'

<MotionProvider animated={settings.motion} ease="fluent" pace={1}>…</MotionProvider>
// or, in the entry file, with what the user chose:
applyMotionFeel({ ease: 'ease-out', pace: 1.5 })
```

`ease` is the curve of every movement: `fluent` (the default), or `ease-in-out`, `ease`, `ease-out`, `ease-in` (the four of CSS;
`MOTION_EASE_NAMES` lists them for a settings page). Under `fluent`, Sigrid uses separate curves for entering, leaving and moving in place. In Rich, the position and scale of floating menus and dialogs use a spring when bounce is on. The fade keeps the
entrance curve. `pace` ranges from 0.5 to 2 and defaults to 1. It multiplies the preset's base times
(90, 140, 190, 280 and 340 ms for Rich) together with each movement's speed. What moves by script reads the
choice at each movement; what the stylesheet moves reads it from variables on the root (`--motion-fast`,
`--motion-ease-move`…: `motionVariables`). A part added to the toolkit takes its time and its curve from there and
writes none of its own. Where a browser cannot ease a height to and from `auto`, what opens in place only fades.

Every movement has a name in the registry (`MOVEMENTS`: `press`, `popup`, `popup-items`, `drawer`, `nav-page`, `screen-expand`, `button-morph`, `pop-burst`, `switch-bounce`, `speed-dial`, `row-enter`, `reject`…)
and its own variable (`--motion-t-drawer`), 0 when it does not play. A movement swept from the keyboard many times a
day (the command palette, the panel of a tab) is still until it is turned on. What a person may choose is
`MotionSettings`: a preset (Rich `premium` by default, Calm `calm`, Minimal `quiet`), each movement on or off and at its own speed, and
each behaviour over what the preset says (`bounce`, `stagger`, `follow`, `swing`). What keeps moving by itself is the
`loop` movement (Rich only until it is turned on). `MotionChoice` also holds still, with one switch each, the three
causes of movement the person did not start (`MOTION_CAUSES`: `itself`, `pointer`, `elsewhere`). An app does the same
with `withCause(cause, on, settings)`, reads it with `causePlays` and changes one movement with `withMovement`. See
[ADHD-first motion](motion.md#adhd-first-motion) for the rules and what checks them:

```tsx
import { MotionProvider } from '@acaprino/sigrid'
import { MotionChoice, applyKeptMotion, useKeptMotion, useMotionCommands } from '@acaprino/sigrid/assemblies'

const KEPT = { storageKey: 'myapp.motion', defaultEnabled: true }
applyKeptMotion(KEPT)                       // in the entry file, before the first paint
const [kept, change] = useKeptMotion(KEPT)  // what the person chose, kept between visits
<MotionProvider animated={kept.enabled} ease={kept.ease} pace={kept.pace} settings={kept.settings}>…</MotionProvider>
<MotionChoice value={kept} onChange={change} text={words} />   // in the app's settings
useMotionCommands(KEPT)                     // the presets in the palette, inside CommandsProvider
```

See [Motion patterns](motion.md) for the controls, settings, and verification of individual movements. The
[motion registry ADR](adr/0002-motion-registry.md) records the design decisions.

## Toolbar and title bar

`Toolbar` is one row of actions and a single Tab stop (Base UI's `Toolbar`: the arrows move among the items).

- `ToolbarButton`: with no children it shows an icon alone, and its `label` is its accessible name and its hint (with
  `shortcut` after it); `pressed` makes it a switch with the selection tint; `variant="default"` is the one solid
  action (R3). With a mouse it is pressed on 6px above and below what it draws and 2px at each side (a 28px icon is a
  40px target), never over the next tool; a finger gets the toolkit's `touch-area`.
- `ToolbarSearch`: a magnifier that opens into a `SearchField` on a press, or when the app sets `open` from its own
  key; Esc empties and closes it, and so does leaving it empty.
  `closed="field"` rests it as a quiet field with its name and key.
- Short of room the bar gives way in fixed steps measured on the toolbar itself, not on the screen: under 448px a word
  beside an icon goes (`keepWord` keeps it) and the search field is its magnifier; under 256px the title goes. Wider
  than that, the words also go while the tools do not fit (long words, another language, many tools) and come back
  when the bar is as wide as they need; with `wrap`, a bar whose icons alone still do not fit goes on to a second row.
- `ToolbarPager`: where the open item stands among the others («2 of 6», `words.toolbar.count`) and the buttons to
  the one before and after (`previousLabel`, `nextLabel`, with their keys); at the ends the button that leads nowhere
  is disabled. `direction="horizontal"` for pages side by side.
- `ToolbarBrand`: the app at the start of the bar, as in Imago's apps: a square in the accent with the initial of
  its `name`, and the name beside it; `mark={false}` shows the name alone, and `page`
  puts the place after it («Daodan › Settings»).
- `ToolbarTabs`, `ToolbarTab`: the views of the app as words in the bar, after the brand, as in Xiox; the current one
  has the stronger text and a short accent bar. They can also sit in a toolbar directly under the bar (`AppShell`'s
  `tabs`), in a bar at the foot of the window beside a tool (`bottomBar`, with `edge="top"` and `layout="stacked"`;
  the places alone at the foot are `BottomTabs`, the part made for them) or small in the
  status bar (`footer`, with `size="sm"`). A `ToolbarButton` with a word shows its `shortcut` after it («Commands Ctrl K»).
- `ToolbarMenu` and `ToolbarSplitButton` take `DropdownMenu` items. On a split button, `primaryDisabled`
  disables the `onClick` action, `menuDisabled` disables the arrow and `disabled` disables both. An empty
  menu always disables the arrow. Give the two buttons distinct names with `label` and `menuLabel`.
  `AppMenu` opens the same groups as `Menubar` through one labelled button.
- `ToolRail` arranges tools vertically. Up and Down move over closed menu triggers. Enter or Space opens
  a menu and the arrows then move through its items. Escape returns focus to the trigger.
- `Ribbon` takes tabs with stable `id`, `label` and `tools`. Control it with `value` and `onValueChange`.
  If the current tab disappears or becomes disabled, the first enabled tab is shown. Tab passes through
  any shared controls in `end` before reaching the active toolbar.
- `SelectionToolbar` announces its `summary` and calls `onClear` from its clear button or Escape.
  While a focused button shows its hint, the first Escape closes the hint and the next one clears.
  Supply a `returnFocus` ref to a control that stays mounted. A null summary hides the bar and an
  otherwise empty `AppShell actions` region releases its space.
- `NavDock`, `NavStrip` and `PlaceSwitcher` share `FramePlace[]`, `value` and `onValueChange`. The
  [frame presets](patterns.md#picking-a-frame-frameshell) are `canvas`, `sections` and `studio` respectively.
  `NavStrip` uses the existing navigation landmark inside `AppShell tabs` and supplies its own elsewhere.
- [`FullscreenMenu`](patterns.md#full-screen-navigation) shares the same places, selection and
  reselection callbacks. It works independently of the frame preset. Choose a `layout` and a
  `transition`. Its `trigger` is an icon by default or a labelled pill for `pill-expand`.
  Pass `trigger="icon"` or `trigger="pill"` to choose the opener independently.
- `Breadcrumbs` takes an ordered path and calls `onNavigate` with an ancestor id. When the activated
  control disappears, the new current item receives focus unless the app has already moved it.
  `HistoryButtons` in a toolbar takes visit labels and calls `onNavigate` with a zero-based visit index.
- `ToolbarTitle`, `ToolbarSpacer`, `ToolbarGroup`, `ToolbarSeparator` lay the row out.

`TitleBar` is the bar that holds it at the top of a window. On a web page it is a top bar and nothing more. It becomes
the frame of a window from outside, so the toolkit imports no shell:

| What | On the web | In a shell without a frame |
|---|---|---|
| Moving the window | nothing to do | `app-region: drag` is already on the bar and off its controls (theme.css); a shell with its own mark passes it as `dragProps`, and the bar, the toolbar, the title and the spacers carry it |
| The system's buttons over the page | `--titlebar-start` and `--titlebar-end` follow `env(titlebar-area-*)` (an installed web app with the window-controls overlay) | the app sets the two variables if the shell keeps room for its own buttons |
| Minimize, maximize, close | not drawn | `WindowControls` draws them and calls the app back |
| Snap Layouts of Windows 11 | nothing | the shell lays the system's hit area over the middle button: `maximizeRef` gives it the button to measure, `maximizeState` shows the hover and press the system reports |

```tsx
// An app in Tauri on Windows, with `decorations: false`. The same component on the web: no dragProps, no windowControls.
const win = getCurrentWindow()
<TitleBar
  dragProps={{ 'data-tauri-drag-region': '' }}
  windowControls={<WindowControls maximized={maximized} onMinimize={() => win.minimize()} onMaximizeToggle={() => win.toggleMaximize()} onClose={() => win.close()} />}
>
  <Toolbar aria-label="Mail">
    <ToolbarTitle>Inbox</ToolbarTitle>
    <ToolbarSpacer />
    <ToolbarSearch label="Search the mail" shortcut="Ctrl K" value={text} onValueChange={setText} />
    <ToolbarButton label="Archive" shortcut="E" icon={<Icon name="archive" />} onClick={archive} />
    <ToolbarButton label="New message" variant="default" icon={<Icon name="plus" />}>New</ToolbarButton>
  </Toolbar>
</TitleBar>
```

Two more switches make a page behave as a program in a window of its own; a page in a browser tab leaves them off.
`AppShell desktop` opens overlays under the title bar so the window can still be moved and closed.
[Reading and copying text](#reading-and-copying-text) applies in both desktop and web frames.
`useDesktopGuard()` takes away the browser's own keys (reload, print, find, the
developer tools), its right-press menu outside fields, the mouse's back and forward buttons and the dragging of
pictures and links; `ownKeysIn` names a terminal or an editor that keeps its keys.

The bar's height is `--titlebar-height` (a dense control and 8px above and below it: 48px at normal density).
`TitleBar size="compact"` is the thin caption of a classic desktop program (32px), and the toolbar inside it takes
28px items by itself; `Toolbar size="sm"` asks for them anywhere. Text `ToolbarButton`s that open a `DropdownMenu`
make a menu bar («File», «Edit», «View») out of the same parts.

## The command palette

`CommandPalette` is quick access to everything an app can do: a dialog near the top of the window with one field,
optional nested command pages, a `Recent` section, calm in-row asynchronous feedback and a keyboard hints footer
(hidden on touch phones). Typing fuzzy-matches labels, camelCase initials, `keywords` and nested pages (`fuzzyMatch`
is exported from `@acaprino/sigrid/assemblies`), ranking closer hits first and highlighting matched characters inline.
Arrows (and Home/End while empty) move; Enter runs a leaf command or drills into a `children` page (with optional
`placeholder`, clickable breadcrumb chips and `Backspace` on an empty field to go back). For synchronous commands,
Enter closes the palette, hands focus back to what had it and runs the command, which may move focus on. For async
commands returning a Promise (from `useCommand` `run`, `Command.onSelect` or `CommandPalette.onSelect`), the row shows
a calm non-looping busy status (`Running…` + clock icon), holds a brief check on success before closing, and stays open
with an error indicator (`data-state="failed"`) if refused (`false`) or rejected. Each command shows its own shortcut
at the end of its row (or an external link icon when `href` is set). `defaultRecent` seeds the `Recent` section on the
empty root page and `recentLimit` caps it (default `3`; `0` disables recents). `useCommandKey(open)` binds Ctrl+K
(Cmd+K on a Mac).

```tsx
const [open, setOpen] = useState(false)
useCommandKey(() => setOpen(true))
<CommandPalette open={open} onOpenChange={setOpen} defaultRecent={['find']} commands={[
  { id: 'find', label: 'Search in this view', shortcut: 'Ctrl F', onSelect: find },
  { id: 'move', label: 'Move to…', placeholder: 'Move to which folder?', children: [
    { id: 'move.inbox', label: 'Inbox', onSelect: () => moveTo('inbox') },
    { id: 'move.archive', label: 'Archive', onSelect: () => moveTo('archive') },
  ] },
  { id: 'settings', label: 'Go to Settings', group: 'Go to', shortcut: '4', onSelect: () => go('settings') },
]} />
```

An app can also declare each command once, near the state it acts on, and let the toolkit run its key and list it:
`CommandsProvider` around the app holds a registry; `useCommand({ id, label, group, keys, keywords, href, when, run })` declares a
command for as long as its component is mounted; a `CommandPalette` with no `commands` lists the declared ones in their
order, by group, those that cannot be done now (`when: false`) dimmed, and Ctrl+K (Cmd+K on a Mac) opens it: that is
the registry's own command, `PALETTE_COMMAND`, turned off with `palette={false}`. Returning a Promise from `useCommand`
`run` drives the palette's calm in-row progress and refusal stay-open behaviour automatically. A key is written as
`KeyboardEvent.key` names it after `Ctrl`, `Alt` and `Shift` (`Escape`, `F6`, `Ctrl+F`, `Shift+?`, `Ctrl++`). Where it
belongs to what has the focus it is left there: a plain key in a field (but Escape and the function keys), Enter,
Space and the arrows on a control, a key without Ctrl or Alt in an open dialog or menu, a plain key a widget handled,
every key in the places `ownKeysIn` names. `useCommands()` gives the list, each key in the words of the system and of
the app (`formatKeys`, `Words.keys`), and `useCommandPalette()` the palette's open state for a button. `KeyHints`, in
the window's foot, names the keys that work now of the commands the app picks:
`footer={<KeyHints ids={[PALETTE_COMMAND, 'search', 'close']} />}` («Ctrl K Commands · Ctrl F Search in this view»),
hidden on a phone.

```tsx
<CommandsProvider>
  <App />  {/* inside: useCommand({ id: 'close', label: 'Close the detail', keys: 'Escape', when: open, run: close }) */}
  <CommandPalette />
</CommandsProvider>
```

## Interaction bridge

`CommandsProvider` mounts (or adopts an outer) `InteractionProvider`, a lightweight semantic event bridge (`@acaprino/sigrid`)
that connects user actions, keyboard shortcuts, the command palette, distant targets and the outer shell with zero
coupling to notices or platform APIs:

- **Declarative controls (`<Button command / onAction / hold>`, `<Count cue>`, tactile feedback)**: `<Button command="item.archive" />` binds
  directly to a registered command (syncing `disabled`, `aria-pressed`, async busy state, `confirmText` and keyboard/palette
  press pulses, and reporting unresolved ids in `.orphans()`). For local actions, `<Button onAction={fn} cue="..." undo={...} confirmText="Saved">`
  handles async busy locking, bridge events, undo offers and error recoil in one prop, and `hold` (`true` = 900 ms or custom ms)
  turns a button into a deliberate hold control (pointer + Space/Enter) with a linear fill bar. `<Count cue="archive" />`
  pulses calmly when its named cue fires (coalesced within `CUE_COOLDOWN_MS`, still under reduced motion). `FormField` recoils
  briefly when an error appears, `Checkbox` draws its stroke along its path when motion is enabled, and `Slider` and `SwipeDeck`
  emit `detent` events across steps and swipe thresholds.
- **Commands emit lifecycle events**: `useCommand` accepts sync or async `run`, optional `cue`, `undo` and `tone`. Running
  a command from keyboard, palette, pointer or code emits `start` then `commit` on success. A throw, rejection or
  `false` result emits `reject`, for both `run` and `Button onAction`. Return the write's promise to keep duplicate
  submissions blocked while it runs and show confirmation only when it succeeds.
- **Decoupled R12 Undo (`useInteractionUndo`)**. Call `useInteractionUndo({ onOffer, onConsumed, onFailed })` once at
  the app or shell root. Wire `onOffer` to `Toasts` or the shell's notice stack and `onConsumed` to remove the notice.
  Use `onFailed` to show the error and keep the same retry action. The hook keeps up to ten entries, runs one reversal
  at a time and binds `Z` outside text fields and `ownKeysIn`. The [starter](../agents/starter/src/App.tsx) has the wiring.
- **Cross-component cues (`useInteractionCue`, `useInteraction`)**: connect an action to a distant counter or section by
  name (`cue: 'archive'`). Signals to the same target coalesce within `CUE_COOLDOWN_MS` (160 ms) so bulk updates stay calm.
- **Opt-in sound**. Mount `InteractionSound` once inside `CommandsProvider`. It listens for committed actions, toggles,
  deletions, refusals, undo, step and gesture thresholds, and feedback cues. Select any of the built-in Web Audio sounds
  for an event with `sounds={{ toggle: 'felt-click', detent: null }}`. A missing entry uses the event's default, and
  `null` mutes that event. Switches and checkboxes emit toggle feedback on user activation. Sounds are rate-limited and
  respect tab visibility and reduced motion. To keep sound under reduced motion, pass `respectReducedMotion={false}` to
  both `InteractionSound` and `SoundSettings`. A `createContext` factory returns a context the app owns: Sigrid never
  closes it, so return the same instance on every call.
  In your Look settings, use `SoundSettings` and `useKeptSound(storageKey)` from `@acaprino/sigrid/assemblies` to let people
  audition sounds, set the volume and configure each event. Pass the kept value to both `<SoundSettings value={sound} onChange={setSound} text={text} />`
  and `<InteractionSound {...sound} />`. Sound is off until the person turns it on; an app that wants it on from the start
  passes `useKeptSound(storageKey, { defaultEnabled: true })`, and a choice the person made is kept either way. The [settings example](../agents/examples/settings.tsx) runs at `/settings.html`
  when the showcase is running (`npm run showcase`). Each component demo in the catalog also has a **Sound settings**
  panel. The panel keeps settings for that demo and lets you audition each assignment or try it on the live controls.
  Pass `pack={THEME.soundPack ?? undefined}` (or any `InteractionSoundPackId`: `'precision'`, `'telemetry'`, `'mechanical'`, `'chrono'`,
  `'felt'`, `'warm'`, `'editorial'`) to `InteractionSound` and `SoundSettings` to select one of Sigrid's seven
  procedural Web Audio packs — every interaction sound is synthesized at playback with zero bundled audio files.
  The [sound provenance](component-provenance.md#interaction-sounds) documents the synthesis bank.
- **Typed command & cue registries (`SigridCommands`, `SigridCues`) and `command-with-onclick` lint**: optionally augment
  `SigridCommands` and `SigridCues` via `declare module '@acaprino/sigrid'` to turn `useCommand`, `<Button command cue />`,
  `<Count cue />`, `KeyHints`, `useInteractionCue` and `useInteraction().cue` into strictly typed unions with IDE
  autocomplete (unaugmented apps stay `string`). `sigrid-check` also flags `<Button>` tags combining `command` or
  `onAction` with `onClick` (`command-with-onclick`, error by default).
- **Shell & native bridge (`useInteractionEvents`, `useInteractionFeedback`)**: subscribe once at the root for custom
  telemetry or native Tauri feedback (`useInteractionFeedback` from `@acaprino/sigrid/tauri`, opt-in, plain JSON
  payloads, zero Tauri load in a browser). In the browser, `window.__sigridInteractions` exposes `.events()` (last 50)
  and `.orphans()` for tests and coding agents.

## Light, dark and the system's look

In every app of the suite the person chooses light, dark or the system's look in the same place: three commands of
the palette, «Light theme», «Dark theme» and «System theme», each with its icon (`sun`, `moon`, `appearance`), in a
group of their own («Look»), the one in use checked. Each name stands alone, without the heading, so a screen reader
says «Light theme, checked». No app draws a switch for it or writes these commands. The app makes two calls with one
constant, its look and the key the choice is kept under: `applyKeptScheme` in its entry file, before React renders,
and `useSchemeCommands` inside its `CommandsProvider`, which declares the three commands where it is called.

```tsx
// main.tsx, before createRoot(…).render(…)
const LOOK = { theme: colorPalette({ id: 'tasks', label: 'Tasks', color: '#006398' }), storageKey: 'tasks.scheme' }
applyKeptScheme(LOOK)

// in the app's component, inside <CommandsProvider>
const { scheme } = useSchemeCommands(LOOK)
useWindowTheme(scheme) // a Tauri app, from '@acaprino/sigrid/tauri': the window's frame follows
```

`applyKeptScheme` puts the kept scheme on the root as soon as the entry's script runs. What the page paints before
that is the stylesheet's (`theme.css`: the gray baseline in the system's scheme), so a page whose stylesheet paints
before the script runs can show the system's scheme for a moment; the toolkit has no way of its own to hold that paint.

Choosing one puts the app's theme in that scheme on the document's root at once (`applyTheme`) and keeps the word
(`light`, `dark` or `system`) under the key in `localStorage`: every page and every tab of the app that uses the same
key follows it. The system's choice is the default and follows `prefers-color-scheme` while the page is open; a value
kept that is not one of the three is the system's. The storage is the answer whenever it can be read: what another
page keeps there, or a clear, is followed, and a choice the storage refuses to write (its quota full) does not hold.
Only where the browser gives no storage at all (turned off or blocked, as some private modes do) does the choice hold
in the page, until it is closed. On a server nothing reads the browser's storage: the hook says the system's choice,
drawn light (as `useMedia` does there), and `applyKeptScheme` puts nothing. The hook says `{ choice, scheme }`, the
scheme drawn now, for a part that draws in it: a Tauri app gives `scheme` to `useWindowTheme` (`@acaprino/sigrid/tauri`)
so that the window's frame follows. The look is what `applyTheme` takes but the scheme (`theme`, and the user's `tone`,
`own` or `palette`), given as the same objects at every render (a constant, or `useMemo`). The words are
`useWords().scheme`. Any command that chooses one of several says so with `checked` (`useCommand`, or a `Command`
given to the palette): the one in use has a check in the ink at the end of its row, the look of `Combobox`'s chosen
option, and the others keep its room. For a screen reader it is `aria-checked` on the option, because `aria-selected`
marks the highlighted row.

## Choosing a shade from a colour fan

Use `ColorFan` from `@acaprino/sigrid/components` when colours come in families. Omit `cards` for the
eighteen Sigrid colours, each with five shades. For a paint chart, pass a label and an ordered array of
distinct `#rrggbb` samples per card, from the tip to the pin. The first occurrence of a colour wins.
Invalid samples and cards left empty are skipped. The colour values stay the same in dark mode.

```tsx
<ColorFan
  aria-label="Wall paint"
  cards={[
    { label: 'Clay', shades: ['#ffdcbb', '#ff925c', '#df7169'] },
    { label: 'Water', shades: ['#a4e7dc', '#00b2d3', '#117fa7'] },
  ]}
  defaultValue="#ff925c"
  onValueChange={setPaint}
/>
```

Use `value` for controlled selection. A drag previews samples and calls `onValueChange` once on release
over a different shade. Press Escape to cancel. The pin folds the deck, and `defaultOpen={false}` starts
it folded. The previous and next buttons and the arrow keys on the swatches reach every colour without
dragging. The `color-fan` movement settles from the current angle. Stagger lets the outer cards lead.
Bounce lifts the chosen card around the fixed pin. A press on a moving shade pauses the hinge until release
or cancellation. See [motion settings](motion.md#transitions-by-component).

## A tree of rows

`Tree` is a list of nested rows on Ark UI's TreeView, for files and folders or any hierarchy: each node has an `id`, a
`name`, an `icon` (a meaning of Sigrid's icons, `folder` and `file` among them) and an `openIcon` for a branch while it is open (`folderOpen`), a short fact at the end (`meta`, in tabular
figures) and a `count` after it (a `Count`, R5), and either `children` or `hasChildren`, whose rows `loadChildren` brings
when the branch is first opened. The rows look like every list of things (`ItemRow`): under the pointer a share of the
selection tint, the chosen row the whole tint and the short accent bar at its start. The rows are one Tab stop (the
chosen row when it is in sight); Down and Up move, Right opens a branch and then goes in, Left closes it and then goes
out, Home and End reach the ends, the first letters typed reach a name, `*` opens the branches beside the row, Enter,
Space or a press choose (and open or close a branch); Enter, Space, Right and Left with Shift, Ctrl, Alt or Meta held are
not the tree's, and Right and Left swap in a language written from the right (in an `AppShell`, or under a `DirectionProvider`). `onOpen` hears Enter or a double press on a row (open the file,
enter the folder) besides the choice, and does not open or close a branch (Right, Left and a press do); `followFocus` makes the choice follow the arrows
(`onSelect` once for each), for a tree beside its details; `onKeyDown(event, id)` is asked first about a key on a row
(`j` and `k` that move the choice, Delete: `preventDefault()` makes the tree do nothing with it) and `typeahead={false}`
leaves the letters to the app; when the app changes `selected` with a key of its own, the tree scrolls to that row (with `virtual`) and,
if the focus is in the tree, takes it there, so Enter is for the row chosen; a node `disabled` stays in the way of the keys but is neither chosen, opened nor asked for; `virtual` draws
only the rows in sight, for thousands of them (the box needs a height), and keeps the row that has the focus in the page while the focus is in the tree. One row is chosen: `selected` and `onSelect` for the app's choice,
or `defaultSelected`; the open branches likewise (`expanded`, `onExpandedChange`, called only when the list changes,
`defaultExpanded`). The chevron is the sidebar's and turns only with `animated`. A closed branch's rows are not in the
page.

A branch that loads says «Loading» and takes no second opening; one whose load failed says «Not loaded» and stays
closed, and opening it again tries again. Loaded children belong to the node object they were loaded for: build the
nodes once (a constant, state, `useMemo`); when the app gives another object for an id (another project, a refresh) or
none, its children are dropped and a load still under way is given up (its signal aborts), so one project's rows never
show in another.

With `search` a field above the rows filters them; the text can also be the app's (`query`, `onQueryChange`,
`defaultQuery`), typed in that field or in one of the app's own (then without `search`). `match(node, query)` says what
is found (by default the name holds the text, whatever the case): a node found shows with all it holds, a branch that
leads to one shows opened, and an app counts the finds with the same function over its nodes. A branch never loaded is
not searched: to have it searched, give its children. Nothing found says «No results», the word of every search. What
the person opens or closes while filtering is theirs: clearing the filter gives back their own branches, with those
changes.

A screen reader hears a tree named by the app; the row that has the focus is the `treeitem` itself, branch or leaf,
named by its name, with its level, whether it is open and whether it is chosen, and the fact, the count or the state of
its load after it. It is not the graph: `GraphCanvas` draws things joined by lines.

```tsx
const FILES: TreeNode[] = [
  { id: 'src', name: 'src', icon: 'folder', openIcon: 'folderOpen', children: [{ id: 'src/app.ts', name: 'app.ts', icon: 'file', meta: '4 KB' }] },
  { id: 'remote', name: 'remote', icon: 'folder', openIcon: 'folderOpen', hasChildren: true },
]

<Tree aria-label="Files" nodes={FILES} search selected={file} onSelect={setFile} defaultExpanded={['src']}
  loadChildren={(node, signal) => fetchFolder(node.id, signal)} className="h-full" />

// The app's filter: the whole path, and the count of finds with the same function.
const byPath = (node: TreeNode, query: string) => node.id.includes(query.trim())
<Tree aria-label="Files" nodes={FILES} query={query} onQueryChange={setQuery} match={byPath} />
```

## A dock of panels

`Dock` (`@acaprino/sigrid/dock`) is a dock of panels the person lays out: groups of tabs they split, move, float, fill the
dock with and close. The docking is [Dockview](https://dockview.dev)'s, whole and as it is; the look and the words are the
toolkit's. It has its own entry, so an app without a dock does not load Dockview, and it puts Dockview's stylesheet and its
own look of it in the page: the app imports no CSS. Dockview's types an app writes its panels with (`DockviewApi`,
`IDockviewPanelProps`, `IDockviewPanelHeaderProps`, `SerializedDockview`, ...) come from the same entry.

```tsx
import { Dock, DockTab, useDockPanelVisible, type DockviewApi, type IDockviewPanelProps } from '@acaprino/sigrid/dock'

function Shell({ api }: IDockviewPanelProps) {
  const visible = useDockPanelVisible(api)        // a terminal fits itself when it comes on screen
  return <Terminal id={api.id} fit={visible} />
}
const COMPONENTS = { shell: Shell }                // kept outside the render: Dockview reads it by name

function lay(api: DockviewApi) {
  api.addPanel({ id: 'build', title: 'Build', component: 'shell', params: { icon: 'terminal' } })
  api.addPanel({ id: 'log', title: 'Log', component: 'shell', params: { icon: 'code', closable: false },
    position: { referencePanel: 'build', direction: 'below' } })
}

<Dock label="Terminals" components={COMPONENTS} defaultLayout={lay}
  layout={saved} onLayoutChange={(layout) => save(layout)} onReady={(api) => (dock.current = api)} />
```

- Panels are Dockview's: `components` names what draws each panel, `api.addPanel` opens one (`position` beside, below or
  `within` another panel or group, `floating` for a floating group), `api.getPanel(id)?.api.close()` closes it. A panel's
  content is drawn once and keeps its state when its tab is moved, its group is floated or filled, or a group is split around
  it. `useDockPanelVisible(api)` says whether it is on screen (a hidden tab, a group behind a filled one), for work that should
  pause there; `useDockTitle(api)` reads its title live.
- The tab is `DockTab`: the title, an icon (`params.icon`) or a person's colour as a dot (`params.color`), the close button
  (none with `params.closable: false`) and a middle press that closes. A count after the title is the app's: a tab of its own
  around `DockTab` gives it (`count`, `countLabel`), as `tabComponents` for some panels or `defaultTabComponent` for all.
- A group's bar has buttons (`groupActions`, `['float', 'maximize', 'popout']` when absent, `'close'` to add the group's
  close): float the group out of the grid, put a floating group back in the layout, fill the dock with the group (where
  there is more than one) and put it back, open it in a window of its own. A tab's menu (right button, Menu key) closes it,
  the others or all, fills, floats and opens it in a window; `getTabContextMenuItems` replaces the menu, and `dockTabMenu`
  gives the toolkit's to an app that adds its own entries to it.
- The layout is the app's to keep. `layout` is put back when the dock is made, after a check (`isDockLayout`: Dockview's
  serialized layout, at least one panel, every panel drawn by a known component, no window of its own unless the dock has
  them); a layout that does not pass, or that fails, gives way to `defaultLayout`. `onLayoutChange(layout)` is told once the
  layout stays still for `layoutDelay` ms (400), and when the dock goes away with a change not yet told. `restoreDockLayout`
  does the same check and putting back for an app's own «Reset layout» or «Load layout».
- A narrow dock (under `tabsBelow`, 480px when absent; `false` never) shows its groups as the tabs of one group, each panel
  the whole width. When it is wide again the person's layout comes back in the proportions Dockview keeps for it (the ones it
  had wide, not the ones a window pressed narrow or short shows), with the panels they closed or opened meanwhile, the tab
  each group showed and the group that filled the dock, and it is that layout `onLayoutChange` is told. A dock
  made narrow puts back `layout`, or runs `defaultLayout`, at a desktop width first (`api.width` is then 1024, or twice
  `tabsBelow`): size the panels for a wide dock.
- A group that fills the dock leaves the others out of the keys' and the screen readers' way (`inert`) until it is put
  back; the floating groups stay usable over it.
- Dragging works by pointer events (`dndStrategy="pointer"`): a desktop webview (Tauri on Windows) does not intercept them.
  `dndStrategy="html5"` takes drops from outside the dock. Floating groups stay in the window
  (`floatingGroupBounds="boundedWithinViewport"`); `disableFloatingGroups` turns them off. A window of its own needs a blank
  page of the app to open in: its address is `popout`, and without it the dock offers no such window.
- The look is a theme of Dockview whose variables are the toolkit's tokens: the ground, the lines, the accent of the group the
  keys go to, the menus as `DropdownMenu`'s, the corners of the theme's shape (square under `square`), the strip as tall as a
  control of the density. The tabs slide as one is dragged where motion is on (`animated`, `MotionProvider`). `gap` puts room
  between the groups. What it says (the buttons, the menu, the announcements a screen reader hears after a change) is
  `useWords().dock`.
- Everything else Dockview has passes through: `onDidDrop`, `onWillDrop`, `singleTabMode`, `locked`, `disableDnd`,
  `hideBorders`, `defaultHeaderPosition`, groups of tabs (in the toolkit's eighteen colours), and the whole `DockviewApi` from
  `onReady`.

`ContextMenu` is a menu on any element, opened with the right button, the Menu key or Shift+F10 (a text field keeps the
system's own menu). It wraps what it is for without a box of its own; the entries are data (an action with its `icon`,
`shortcut` hint, `disabled` and `destructive`, a submenu with `items`, a `heading`, `"separator"`) and are read when the menu
opens: `items` may be a function, told the element that was pressed, so one menu around a whole list says which row it is on.
It is `DropdownMenu`'s card and rows, so it moves with the arrows and gives the focus back when it closes. Its action is also
a button somewhere the person can reach: a touch screen has no right button.

`MarkdownBlocks` draws a fenced block of code («```ts» to «```», or «~~~»; unclosed it runs to the end, so an answer still
arriving shows as code from its first line) as a quiet box in the mono face, with the language and a `CopyButton`, in
the theme's colours of code (below). A table («| a | b |» over «| --- | :-: |», then its rows) is drawn with quiet lines under its rows; a colon
in the second line sets the side of a column, and a table wider than its place scrolls sideways. A link is shown
underlined and not followed, with its address as a hint; `onLink(href)` makes the links real anchors that hand their
address to the app (http(s), mailto, and the places of the same documents: `#anchor`, `/path`, `./page.md`; any other
scheme stays text). `plugins` (a list of `MarkdownPlugin`: `languages` and `render({ code, lang, source, open })`) draw a
fenced block of their language in place of the code box: `mermaidPlugin` (`@acaprino/sigrid/mermaid`) draws a
«```mermaid» fence as a diagram, [`diagramPlugin` / `createDiagramPlugin`](diagrams.md#markdown-and-coding-agents)
(`@acaprino/sigrid/graph`) draws `sigrid-diagram` fences from JSON with zoom controls, a raw source toggle, SVG/PNG
export and optional interactive `Diagram` mode, `generativePlugin` (`@acaprino/sigrid/generative`) draws a
«```sigrid-ui» fence as a live streaming `GenerativeSurface`, and an app writes its own the same way, out of the
toolkit's parts (a «```metric» fence drawn with `Metric`); `open` is true while the closing fence has not arrived yet,
and `source` is the block as code, for a plugin that cannot draw the text it was given.

A quote that opens with «[!NOTE]», «[!TIP]», «[!IMPORTANT]», «[!WARNING]» or «[!CAUTION]» (GitHub's callouts; the names
other editors of notes give them, such as «[!info]» or «[!danger]», are read as the nearest of the five) is a callout:
a `Note` in the tone of its kind (a note and an important one `info`, a tip `success`, a warning `warning`, a caution
`error`), its title the words after the mark or else the kind's name (`useWords().markdown.callouts`), its body the
blocks under it. It is a part of the text, so it is never announced as an alert. A quote holds blocks too: a list, a
quote in a quote. A list item indented by two spaces or more under another is a list of that item, to any depth, and
an indented line under an item goes on with it after a line break; an empty line between two items keeps them in one
list, and an ordered list starts at its first number. An image («![words](address "title")») is drawn lazily and never
wider than its place; alone in its paragraph it is a figure, its title the caption, and inside a link (the badges of a
README) it is the link. Where it is drawn from is the app's when it says: `resolveImage(src)` is given the address as
written («attachments/plan.png», an id the app gave an uploaded file) and returns the address to draw (an object URL,
its server's) or nothing to leave the image out. Only the web, `data:image/…`, `blob:` and paths of the same documents
are ever drawn; an image that may not be drawn or does not load is its words beside the mark of an image, read after
«Image not shown» (`useWords().markdown.imageMissing`).

The colours of code (a Markdown fence, `CodeBox`, `CodeView`) are the theme's. By default they are made from its tokens,
so they follow the theme, the scheme and a toned region: info for keywords, success for strings, warning for numbers and
meta, the accent for functions and tags, the spot for types, the secondary ink for properties and the muted ink for
comments and punctuation. A theme that wants its own sets them by role and by scheme: `syntax: { light, dark }` on a
`ThemeDef`, in `colorPalette`, or in a preset's `look` (`extendTheme('ashfall', { look: { syntax: { light: { keyword:
'#7c3aed' } } } })`). The roles are `SYNTAX_ROLES` (`keyword`, `string`, `number`, `comment`, `function`, `type`,
`property`, `tag`, `meta`, `punctuation`); a role left out keeps the toolkit's, and each colour given is moved, as
little as it takes, until it reads at 4.5:1 on the page, the quiet ground of a code box and the sheets. The engine
writes them as `--color-syntax-<role>`. What carries a meaning of its own stays the toolkit's: a line added or removed,
what is wrong, a link.

## Review file changes

Choose `FileChangesReview` from `@acaprino/sigrid/code` for the files in a pull request or an agent's proposed changes.
In the showcase, open **Assemblies → Files and editing → FileChangesReview**.

```tsx
import { FileChangesReview } from '@acaprino/sigrid/code'

<FileChangesReview files={[
  { path: 'src/retry.ts', patch: '@@ -18 +18 @@\n-return 1000\n+return 250' },
  { path: 'test/retry.ts', status: 'added', patch: '@@ -0,0 +1 @@\n+expect(delay(0)).toBe(250)' },
]} />
```

Give each file a unique `path`, its unified `patch` and an optional `status` (`modified` by default, `added`,
`deleted` or `renamed`). An empty patch shows that a text diff is unavailable. The totals count the supplied
changes. Hunk headers give the original and new line numbers. Copy returns the exact patch for that file.

The first file opens by default. Reviewing a file records that you checked it. It never writes to the file.
Pass `reviewed` and `onReviewedChange` to store reviewed paths in the app. Reset them when the change set
changes. With local state, equivalent inputs keep the marks and a new `revision` or changed file list resets them.
For decisions on suggested edits to prose, use [RevisionReview](ai-documents.md).

## A message that stays in the page

`Note` is a message that stays where it is until the app removes it: a failure, a warning, a success, work in progress
or a piece of information (`tone`: `error`, `warning`, `success`, `progress`, `info`, the default), with a `title`, its text (the children), an
optional list (`items`, one entry each) and the buttons that answer it (`actions`). It has no close button: it goes
when its cause is gone.

One need, one look. Which to use:

| What the page has to say | Use |
|---|---|
| Something failed: a view, a panel or a file that could not be read, a task that stopped | `Note` with `tone="error"`, with «Retry» as its action when it can be tried again |
| There is nothing here: an empty list, a search with no result, a view not filled yet | `Empty` |
| Something passed: saved, moved, sent, with «Undo» | a toast (`Toasts`) |
| Work goes on after the action: queued, sending, being checked by another system | `Note` with `tone="progress"` (the clock of a running step, the `info` status fill, «In progress» for screen readers), then the tone of the result when it ends. Never `tone="info"`. Named stages are a `Steps` in its text |

A failure has the same mark wherever it is shown: Sigrid's `error` icon, the circle with an X, in a `Note`, in a toast
with `kind: 'error'`, in a `ProgressRing` and before the «Failed» of a `Progress` or `ProgressSegments` with
`status="error"`, and in the dot of a step of `Steps` that failed.

For progress with a known amount, pass a number to `ProgressRing` or a percentage from 0 to 100 as
`StepItem.progress` on a running step. A ring with `value={null}` uses a clock when its centre is free.
The [task progress patterns](patterns.md#progress-of-a-task) cover compact and full step indicators.
In `ToolCallCard` and `ToolCallGroup`, a clock marks a pending call and a stopwatch marks a running one.

A screen has one protagonist: the figure or the title it is about, at the display size (40px), with everything else at
the size of a row. A figure with a target is a `ProgressRing size="lg"` (160px, the figure inside it, what it is under
it with `caption`); a figure alone is a `Metric size="lg"`, in its card or on the page itself (`variant="plain"`). One
on a screen, first in its content: `docs/mobile.md`, «The protagonist», and `agents/examples/plate.tsx`.

A feed of cards (a meal, a trip, an article each) is made of the card's own parts: `Card media={<Picture … />}` runs
the picture to the card's edges (`mediaSide="top"` or `"start"`), `title`, `description` and `end` are its head, and
`onClick` or `href` makes the whole card one press. The feed lies on the quiet ground (`AppShell ground="quiet"`), so
the cards stand out by their fill: `docs/mobile.md`, «A feed of cards», and the plan of `agents/examples/plate.tsx`.

On a phone a screen begins with its own name, large: `PageHead` stands in `AppShell titleBar` where the frame is
narrow (`useAppShell().sidebar === 'drawer'`), with a quiet line under the title, an action at the end of its line
and, under them, what belongs to the whole screen. `DayStrip` is a week in one row of pills, one day chosen, each
with its short name and a figure of that day: `docs/mobile.md`, «The head of a screen».

Each tone is said three ways, never by colour alone: its icon from Sigrid's set (`info`, `check`, `alert`, `error`), its
colour from the theme engine's status tokens (the soft fill of `success`, `warning` or `destructive`; information has
none and is never the accent, so it is the quiet fill, the ink at 6%), and a word that screen readers read before the
title («Error: Could not reach the server»: an error says `useWords().common.error`, the word of an error toast, and
the other tones `useWords().note`). So a title does not start with the tone's word («Error: …», «Warning: …»): it
would be read twice. An error or a warning is announced when it appears (`role="alert"`); information and a success
are not, and are met in the page's order. A warning that is a fact of the item shown («Read only», «Out of date») takes
`announce={false}`: it is not read again at each selection. A note whose tone changes in place is drawn anew, so an
information that becomes an error is announced as it appears (a button inside it that had the focus loses it).

A long word (a path, a JSON value, an address) breaks where it must, in the title, the text and the list, so the note
never grows wider than its place. A tool's output, with its line breaks, goes in the text as `<Text pre>`. The form is
flat in the page: a status fill, with neither a border nor a shadow (R4). The actions are `outline` or
`ghost`, whose labels read at 4.5:1 on the five fills in every theme; a solid button only if it is the one primary
action of its screen (R3).

```tsx
<Note tone="error" title="Could not reach the server" items={failed.map((file) => file.name)}
  actions={<Button variant="outline" onClick={retry}>Retry</Button>}>
  The map was drawn before these files were read.
</Note>

<Note tone="warning" announce={false} title="Read only">
  It belongs to another project.
</Note>

<Note tone={sent ? "success" : "progress"} title={sent ? "Report sent" : "Sending the report"}>
  {sent ? "Delivered to 12 recipients." : "You can leave this page: the sending goes on by itself."}
</Note>

<Note tone="error" title="The analysis stopped">
  <Text pre>{log}</Text>
</Note>
```

## AI tools and documents

The [AI and document guide](ai-documents.md) covers model and context selection, named prompts, response variants,
verifiable citations, local search and host model adapters. The [Document desk app](../agents/examples/document-desk.tsx)
shows the four document assemblies together. All use the shared English and Italian words.

## A conversation with an assistant

`Chat` (`/assemblies`) coordinates a complete multi-turn assistant or agent thread from data (`messages`, `onSend`,
`busy`, `onStop`, `onRetry`, `onVote`). Represent rich turns as an ordered list of `parts` (`ChatPart`: `text`,
`reasoning`, `steps`, `trail`, `tool`, `steer`, `inquiry`, `permission`, and `card` parts rendered by `Chat.cards`
registered via `defineChatCard`) so every block keeps its place before and after answers; messages without `parts`
still read the legacy per-category fields (`reasoning`, `thoughtSteps`, `trail`, `tools`, `steers`, `inquiries`,
`permissions`). `Chat` composes `Conversation` (re-anchoring to the latest turn when the user sends), `Message`,
`Reasoning`, `ChainOfThought`, flush `AgentTrail`, `ToolCall`, mid-turn steer chips and inline bends (`steer`,
`onQueue`, `onSteer`, `onRemoveSteer`), `Inquiry` and `PermissionRequest` (both supporting flat editable `fields` via
`RequestField`, see [editable requests](chat-editable-requests.md)), `Suggestions`, and `PromptInput`. Pass
`plugins` for Markdown fences inside assistant prose — including [`generativePlugin`](#generative-entry)
(`@acaprino/sigrid/generative`), [`diagramPlugin` / `createDiagramPlugin`](diagrams.md#markdown-and-coding-agents)
(`@acaprino/sigrid/graph`), and `mermaidPlugin` (`@acaprino/sigrid/mermaid`). It decides what every app's chat does
alike: an answer still being written has no vote/copy/retry actions and keeps its reasoning or CoT open until prose or a
pause arrives, «Try again» appears on the last or failed answer only (not while a `parts` turn waits or after an
approval), a failed answer is an error `Note` with «Try again», a suggestion fills the field, `ref.reveal(id)` scrolls
to a part, and `pendingRequests` counts what waits. See
[Cards of the app in a conversation](ai-documents.md#cards-of-the-app-in-a-conversation).

```tsx
<Chat messages={messages} busy={busy} onSend={ask} onStop={stop} onRetry={askAgain} onVote={rate}
  suggestions={messages.length === 0 ? ideas : undefined} empty={<Empty title="Ask about your tasks" />}
  placeholder="Ask about your tasks" />
```

An app whose chat needs another arrangement composes the parts itself. The parts of a chat, the same in every app: `Conversation` (the thread), `Message` (one turn), `ResponseStream` (a live streamed agent answer across every state), `PromptInput` (the
field a message is written in), `Suggestions` (ready-made requests), and, for what an assistant did on the way to its
answer, `Reasoning` and `ToolCall`. The app holds the messages and talks to its model; the parts only draw.

- `Conversation` scrolls: it stays at the latest message while the reader is at the end, so an answer being written
  is followed, and stops following when the reader goes up; a button then leads back. It is a log for screen readers,
  which wait while `busy` and read the answer once, whole. Its turns keep to a centred column, the one of
  `Column width="page" pad="lg"`: hold the field and the title of the screen in it, so their edges line up
  ([a chat as wide as the page](ai-documents.md#a-chat-as-wide-as-the-page)). For a thread of thousands of turns use
  `VirtualConversation` (`@acaprino/sigrid/virtual`), which draws only the turns in sight.
- `Message` with `from="user"` is a quiet block at the end of the row; `from="assistant"` is plain text on the page,
  Markdown when it is a string. Under it, only the actions asked for: `copyText`, `onRetry`, `onVote` (with `vote`),
  and the app's own (`actions`). `below` holds what a user's message has besides its words, under the bubble.
- `PromptInput` grows with the text up to eight lines. Enter sends, Shift+Enter makes a new line (with a finger Enter
  makes a new line and the button sends). Its one button sends; while `busy` it stops the answer (`onStop`), in the
  same place (R14). While `busy`, supplying `onQueue` lets Enter (or «Queue») queue a follow-up for the next turn, and
  supplying `onSteer` lets Ctrl+Enter / Cmd+Enter (or «Now») redirect the running turn immediately while `Stop` stays
  anchored at the inline-end. On a chat screen it is the one solid button (R3). With `onSubmitNow`, Ctrl+Enter (Cmd+Enter on a Mac)
  sends the second way when idle (a note applied at once instead of waiting its turn); `sendLabel` names the button when it
  does something more exact than send. For text written as lines (a capture box, one thing a line), `enter="newline"`:
  Enter makes a new line everywhere, Ctrl+Enter (Cmd+Enter) sends (or queues while `busy`), and Ctrl+Shift+Enter is the second way (or steers while `busy`). A key held
  down sends once. `marks` (`PromptInputMark`: `start`, `end`, `color`) colours the pieces the app recognized under
  the words as they are written, each on the soft ground of its colour (a tint's name, a colour of `COLORS`, any
  `#rrggbb`, or the accent's when none); a mark that no longer fits the text is skipped. Give a list, even an empty
  one, while the field may have marks. `readOnly` shows a text that is not changed nor sent, and `describedBy` is the
  field's `aria-describedby`. With `maxLength` the count shows beside the button over the last fifth of the
  characters. A line parts the row of the button from the text only when the app puts `tools` in it.
- `Suggestions` are quiet chips: `onSelect` usually puts the text in the field, for the user to send or change.
- `Reasoning` and `ChainOfThought` (`/components`) are open while being written (`busy`) and close when done, unless
  the reader toggled them (resetting automatically if a retry starts a fresh run). `Reasoning` holds prose thinking
  aligned under the disclosure chevron; `ChainOfThought` composes `Disclosure` and compact `Steps` (`size="sm"`) for
  step-by-step reasoning traces (`steps`: `label`, `status`, `description`, `meta`, `detail`, `sources` badges),
  showing the active step while thinking and the settled duration in `tabular-nums` once complete. `ToolCall` says a
  tool's name and its state (`pending`, `running`, `success`, `error`) and opens on `input` and `output`.
- `Inquiry` and `formatInquiryAnswer` (`/components`) pause an assistant turn inline for missing human context: omit
  `options` for free text (`Input` or `multiline` `Textarea`, optional quick-fill `suggestions`, controlled `value` /
  `onValueChange`), pass `options` for single choice (`RadioGroup`, compacting above five options into `Select`),
  `multiple` (`Checkbox`, controlled `selected` / `onSelectedChange`), and `allowCustom` («Other…», controlled
  `customValue` / `onCustomValueChange`), or pass flat editable `fields` (`RequestField`, see
  [editable requests](chat-editable-requests.md)), with `outline` Continue and optional `ghost` Skip (`onSkip`). Once
  answered or skipped (`decision`), the card collapses into one `bg-paper-2` status line with optional «Change»
  (`onChange`, returning focus to the reopened field).
- `MatchReview` (`/assemblies`) reviews AI-suggested classifications or mappings (`items`, `targets`, filter tabs,
  per-row confirm checks and batch `onConfirm` locked via `useDecision` with banner and per-row `AnswerResult.fields`
  errors). Changing an item's target away from `suggested` clears confirmation and swaps its confidence percentage to
  localized «Corrected»; when `targets.length > 12` (or `searchable`), each row upgrades from `Select` to
  `SearchableSelect`. Use `variant="plain"` when nested inside a raised `Card` (R4). Works standalone, in `Chat.cards`,
  and in `SIGRID_GENERATIVE`.
- `ActionChecklist` (`/components`) presents an editable checklist or plan (`items` with optional `locked` + visible
  `lockedReason`, `allowAdd` to append checked items, and promise-locked `onConfirm`). Use `variant="plain"` inside a
  raised `Card` (R4). Works standalone, in `Chat.cards`, and as `Checklist` in `SIGRID_GENERATIVE`.
- `ArtifactCard` (`/components`) displays a generated output (`kind`: `document | code | table | diagram | html | file`,
  `status`: `drafting | ready | updated | error` with an explicit still status mark — never a spinner or loop,
  optional `version`, `meta`, `summary`, `onOpen`, `onDownload` and `copyText`, zero solid primary buttons). Use
  `variant="plain"` inside a raised `Card` (R4). Works standalone, in `Chat.cards`, and in `SIGRID_GENERATIVE`.
- `ActionReceipt` (`/components`) is a **host-only** receipt for an autonomous action that already completed (`status`:
  `done | partial | failed | undone`, optional `detail`, `at`, `by`, expandable `facts` via `Disclosure`, `onOpen`, and
  promise-locked `onUndo` omitted once `undone`). Defaults to `variant="quiet"` (`bg-paper-2`, matching settled
  `PermissionRequest` receipts) and accepts `'raised'` or `'plain'`. Never included in `SIGRID_GENERATIVE`: models
  cannot forge completed action receipts or Undo.
- `ChangeSummary` (`/components`) lists metric or state deltas (`changes`) in one hairline-separated surface. Defaults
  to `variant="raised"`; pass `variant="plain"` when placed inside a raised `Card` so raised surfaces never stack (R4).
- `ResponseStream` (`/assemblies`) draws one controlled agent answer through its four states (`status`: `streaming`,
  `stopped`, `failed`, `done`): keep appending to `text` while it writes (a trailing partial word waits until whole;
  triple-or-more backtick fences become copyable, horizontally scrollable code blocks). `steer` renders mid-stream
  `steer` and `queued` chips above the header (first queued chip reads «Next»; more than three fold behind «+ n more»;
  `onRemoveSteer` removes one) and `bends` places quiet dashed `role="separator"` dividers at exact character offsets
  where a steer changed course. `agent` (`{ id, name, color? }`) draws a deterministic 3×3 pixel mark with optional
  contrast-solved tint via `ownColorAttrs`; `meta` (`{ ms?, tokens? }`) formats elapsed seconds and token counts in the
  `done` footer alongside `CopyButton` (`onCopy`) and optional `onRegenerate`. `onStop` (plus `Esc` when `escToStop` is
  on, ignored inside text fields and open modal overlays), `onContinue`, `onRetry` and `onDismiss` wire the footer
  actions. Motion follows live arrivals via the registry (`note`, `chip`, `live`, `row-exit`) with no blur, gradients or
  looping animations, and screen readers hear whole completed sentences politely plus single status announcements.
- Nothing loops: no typing dots, no shimmer, no spinner. A failure of the answer is a `Note` with `tone="error"`
  and «Retry», in the thread.
- `PermissionRequest` (`/components`) is a request for one right that waits for the person's answer (a tool that
  wants to reach a host outside, a command someone proposes): the `title` says who asks and what, `items` exactly
  what would happen, `scopes` how long the answer may hold, optional editable `fields` (`RequestField`, see
  [editable requests](chat-editable-requests.md)), and `onAllow(scope, values?)` / `onDeny(scope)` take the answer.
  One card for one request; with a `decision` it is one line, with «Change» when `onChange` is given, that opens on what
  was asked. The handlers may return a promise. `expiresAt` with `onRenew`, `holdToAllow`, the nine `decision.status` and
  `decision.followUp` are in [Approvals, from the question to the receipt](ai-documents.md#approvals-from-the-question-to-the-receipt).
- `LineChart`, `BarChart`, `ComboChart`, `PieChart` and `RadialGauge` (`/chart`) take an accessible chart name and use Sigrid's
  palette. When the first series has no `hue`, it follows the accent. Other automatic hues avoid it. Legends follow the supplied
  order. `LineChart` and `BarChart` measure the labels on the Y axis. Use `formatAxis` for numeric ticks and
  `formatValue` for the tooltip, or pass `formatValue` alone to format both. Add `referenceLines={[{ value: 16000,
  label: 'Target' }]}` to mark a threshold and `dashed: true` on a line series to distinguish it by its stroke as well
  as its colour. `referenceBands={[{ from: 'Jun', to: 'Aug', label: 'High season', along: 'category' }]}` shades a
  stretch of the category axis, and without `along` a range of values (`from: 60, to: 80`). `ComboChart` draws bars
  and lines in the same plot: each series says how it is drawn (`as: 'bar' | 'line' | 'area'`, bars by default), and
  a series with `axis: 'end'` is read on a second value axis on the right, with `formatEndAxis` for its ticks;
  a reference line or band takes `axis: 'end'` to be read there too. Donuts and radial gauges take `centerValue` and
  `centerLabel`. The plot takes the `height` it is given: in a frame of 28rem or more the legend of a donut or a gauge
  stands beside the ring, and under it in a narrower one. Room over the plot is kept only for the name of a target, a
  point or a band.
- `Treemap` and `FileMap` (`/chart`) draw a whole and the weight of its parts as a map of tiles: `Treemap` from
  `items` (a `label`, a `value`, and when needed a `kind` that gives the tint and a `group` that frames the parts of
  one folder together), `FileMap` from `files` (a `path`, a `size`, a `kind` such as the language). The tints are
  Sigrid's, on the quiet steps of each tint's scale; an app passes no colour. With `onSelect` a tile is a button.
  `total` names a whole larger than the parts (a drive's size, beside the folders listed on it): every share is of it,
  so the map says the share a list beside it says, and the tiles still fill the map.
  A tint can say a state in place of a kind: name the `hue` of each kind and give `neutral` to the state that is the
  rule («Read»), so only the exceptions take colour. A part's `changes` (`added`, `removed`, and `by`, an actor's `id`)
  show their sums in its tile («+64 −12») in place of its share. `actors` makes it the map of a work in progress, such
  as coding agents on the files of a repository: each `{ id, name, at, action, task }` takes a tint and is a disc on
  the part it is `at` (in a `FileMap`, the file's path), full where it edits and a ring where it reads; a part is in
  the tint of who edits it or changed it last and the others are neutral, two editors on one part are a still warning
  tile that says «conflict», and the legend is the actors, each a toggle that keeps its parts and fades the others.
  A screen reader hears each move in a polite live region, and under forced colours a disc is in the system's ink
  (still full or a ring). An actor `at` a part the map does not hold has no disc. The app gives the data and moves
  nothing itself.
- `AgentSteering` (`/assemblies`) is an agent steered while it runs: its plan as `Steps`, the notes that wait for its
  next step, and the field a note is written in (pass `composer={false}` when paired beside `Chat`, whose own
  `PromptInput` already owns the screen's single composer, R3). Enter or the field's button queues a note (`onQueue`); Ctrl+Enter or
  «Now» applies it to the step under way (`onInterrupt`); a waiting note can be applied now or taken away
  (`onRemove`); one button pauses and resumes (`onPause`, `onResume`); a step that failed is retried from there
  (`onRetry`). The app holds the run as data (`steps`, `queue`, `status`, the time written out in `elapsed`) and
  moves a note the agent took from `queue` into that step's `notes`, with the same `id`.
- `LinesComposer` (`/assemblies`) is an app's main capture box, where many things are written, one a line, and then
  kept together: not a chat field. Its text is the body's large size (16px), with room around it; it is `minRows`
  tall even when empty (3 at first) and grows to `maxRows`, or about half of what the person sees, then scrolls.
  Enter makes a new line, with a finger too; Ctrl+Enter (Cmd+Enter on a Mac) runs the `primary` command and
  Ctrl+Shift+Enter the `secondary` one (each a `label`, a `run` given the text, and an optional `icon`); a key held
  down runs once. The commands are buttons with their names and keys in a row under the text that never moves: the
  secondary (a ghost button) at the start, then the app's `tools`, the primary (the one solid button) at the end;
  off while the text is empty or `readOnly`, in their place. A `run` that returns a promise keeps its button waiting,
  and one that throws or rejects is said on it. The field never empties itself: the app holds `value` and empties it
  when its command has done its work, or keeps it when the command failed. `marks` are `PromptInput`'s (`TextMark`).
- `AudioPlayer`, `Transcript` and `Dictation` (`/assemblies`) are sound and speech. `AudioPlayer` plays one recording
  (`src`, a `label`, and a `title` with its `subtitle` for a heading) on a card of its own, or with `plain` inside
  another: its wave is the track and a slider, filled as it plays; it takes `peaks` or works them out from
  the file, says where it is with `onTimeChange` and is sent to a second through its `ref` (`seek`).
  Use `variant="record"` for a circular timeline. Tap or turn the disc to seek, or use the same keyboard controls.
  Pass `artwork` to show a cover at its centre. `Transcript`
  shows the same conversation as `segments` (a `start` in seconds, a `speaker`, the `text`) with its `speakers`: with
  `time` the passage spoken now is marked and kept in sight, and with `onSeek` each stamp goes there. `Dictation`
  shows the words as they are spoken (`text` settled, `interim` still changing), with the microphone, the voice as a
  wave (`levels`) and the time (`elapsed`); `useDictation()` gives it the browser's microphone and speech recognition,
  and an app with its own transcription passes the same props. Such an app passes `busy` («Transcribing…») while it
  still works on the words after the stop: the heading (on the page the line under the button) says so and the button
  keeps its place and its name, busy and not pressable.
  With `autoFocus` the button takes the focus when the card appears, for a card that replaces the control that started
  it. `VoiceRecorder` captures a voice take from one stationary morphing control (`idle` → `recording` with a live
  scrolling waveform → `review` with condensed waveform seeking, playback, Discard and Send), switching automatically
  from a centered `stacked` stage to a thumb-first `compact` layout below 400px (or locked with `layout`); pair it with
  `useVoiceRecorder()` for browser `MediaRecorder` capture, or pass `mode`, `level`, `src` and `duration` from a native
  recorder. `Waveform` (`/primitives`) is the wave on its own.
- `Dictation` has two layouts with the same props. `layout="card"` (the default) is a raised card. `layout="page"` fills
  its region, for speaking at length: give it a height. There the round button stands at the foot between `actions`
  (the way out that discards) and `finish` (the one solid button), `header` is above it on the same ground, and
  `children` take the place of the words and the list whenever it is not listening: pass them only at rest, before the
  dictation starts and after it is closed (`{atRest ? <Welcome /> : undefined}`). The look is chosen with props:

  | Prop | Values | Default |
  |---|---|---|
  | `ground` | `none`, `silk` in the app's colour, rising with the voice | `none` |
  | `voice` | `wave` under the words, `halo` behind the microphone, `both`, `none` | `both` on the card, `halo` on the page |
  | `size` of the words | `sm`, `md`, `lg` | `md` |
  | `list` | `beside` the words where there is room, `below` them | `below` on the card, `beside` on the page |
  | `color` | a tint by its name or a `#rrggbb` | the accent |

  To speak many things at once and see each understood, pass `items`: a list, the newest first, each with its `facts`,
  while `marks` tint what the app recognized in the words. An item keeps its `id` while later sentences correct it;
  `updated` shows the label «Updated» until the app takes it back. `summary` takes the place of the words at the end.
  With `paused` (`true` or `false`) the button pauses and resumes one session instead of ending it; `useDictation` counts `elapsed`
  and `levels` again from each start, so the time of the whole session is the app's to keep. `levels` can be a
  source (`{ subscribe, read }`), so that a new reading draws the voice alone and not the screen around it. It only
  draws: the app transcribes, understands and saves.

```tsx
const player = useRef<AudioPlayerHandle>(null)
const [time, setTime] = useState(0)

<AudioPlayer ref={player} src={call.url} label="Call with Maya" title="Call with Maya" subtitle="12 May" onTimeChange={setTime} />
<Transcript label="Transcript of the call" segments={call.segments} speakers={call.speakers} time={time} onSeek={(seconds) => player.current?.seek(seconds, true)} />

<AudioPlayer variant="record" src={track.url} label={track.title} title={track.title} subtitle={track.artist} artwork={track.coverUrl} />

<Dictation {...useDictation({ lang: 'it-IT' })} placeholder="Press the microphone and speak" />

<VoiceRecorder {...useVoiceRecorder({ onSend: (take) => uploadVoice(take.blob) })} primary />

<Dictation
  layout="page"
  ground="silk"
  listening={listening}
  paused={paused}
  onStart={openMicrophone}
  onStop={closeMicrophone}
  text={text}
  marks={recognized}
  items={caught}
  onRemove={remove}
  levels={levels}
  elapsed={seconds}
  placeholder="Go ahead…"
  actions={<Button variant="outline" size="lg" onAction={discard}>Discard</Button>}
  finish={<Button size="lg" onAction={save}>Save {caught.length}</Button>}
/>
```

```tsx
<Column fill gap="xs">
  <Conversation label="Chat with the assistant" busy={busy} empty={<Empty title="Ask about your tasks" />}>
    {turns.map((turn) => (
      <Message key={turn.id} from={turn.from} copyText={turn.from === 'assistant' ? turn.text : undefined}>
        {turn.text}
      </Message>
    ))}
    {busy ? <Reasoning busy>{thinking}</Reasoning> : null}
  </Conversation>
  <Column width="page" pad="lg" gap="md">
    <Suggestions items={ideas} onSelect={(idea) => setDraft(idea.label)} />
    <PromptInput value={draft} onValueChange={setDraft} onSubmit={send} busy={busy} onStop={stop} placeholder="Ask about your tasks" />
  </Column>
</Column>
```

## A message of mail being written

`EmailComposer` (from `@acaprino/sigrid/rich-text`, with the field its text is written in) is the form of a message:
«To», «Cc» and «Bcc» behind a button until they are asked for or hold an address, the subject, and a text with a
little form whose value is HTML. An address is a chip, closed by a comma, a semicolon, a blank or Enter; one that is
not an address is said so on its chip. The app holds the draft (`EmailDraft`: `to`, `cc`, `bcc`, `subject`, `html`;
start from `EMPTY_EMAIL`) and sends it. «Send», the one solid button, and Ctrl+Enter call `onSend` only with a draft
that can go; otherwise the reason is said in words and the focus goes to «To» (`emailProblem`, `isEmailAddress`).

```tsx
<EmailComposer value={draft} onChange={setDraft} onSend={send} sending={sending} onDiscard={discard}
  contacts={addressBook} display={(address) => names[address] ?? address}
  from={<Select aria-label="From" value={account} onValueChange={setAccount} options={accounts} />}
  attachments={<AttachmentsSection … />} />
```

## The flows a person goes through

Parts for common flows across apps.

- `ConfirmDialog` (`/components`) asks once before a sensitive or irreversible action. Give what will happen as
  its `title`, what is lost as its `description`, «Cancel» (which has the focus) and the one button that does it,
  named by its verb (`confirmLabel`). Red when it destroys something, the solid button with `destructive={false}`;
  with `busy` it waits and the window stays. For routine reversible actions, offer Undo after success. See [feedback and overlays](screen-rules.md#feedback-and-overlays).
- `Wizard` (`/assemblies`) is a path of steps taken one at a time: the path above (`Steps`), one question on the
  screen, «Back» and the one solid button at its foot. The app holds `current` and the answers; a step with
  `canContinue: false` keeps the person there; a step already done is a button of the path. Going back keeps the way
  made: the steps done stay done, and the path leads forward to the step reached, up to one left without an answer.
  When the app itself sets `current` back, or the list of steps changes, the path starts again from there.
- `DecisionInbox` (`/assemblies`) is a queue of open decisions with two answers each. To offer Undo, take an answered
  decision out of `decisions` and pass it again: it opens again with both answers.
- `AuthForm` (`/assemblies`) is the form to sign in or up, in three `mode`s: `signIn`, `signUp` (with `askName`, a
  name too) and `link` (an address alone; with `sentTo` it says where to look). `providers` are the accounts kept
  elsewhere, above the fields. Signing up, the least length of the password (`passwordMin`) is said under its field.
  What is wrong is said under its field. While `busy` the fields are read-only and keep the focus; a refusal of the
  server is `error`. It gives the app what was written (`onSubmit(values, mode)`) and knows no server.
- `ContactForm` (`/assemblies`) collects a name, reply address and message. It focuses the first invalid field and
  calls the app's `onSubmit` with the trimmed values. The callback can return a promise. Returning `false` or
  rejecting keeps the draft available for retry. On success, the form focuses the confirmation and offers a fresh
  form. Its labels and feedback are the `contact` group of the words, in the language of `WordsProvider`.
- `Lightbox` (`/assemblies`) shows `images` one at a time, large and whole, with the caption, «2 of 5» and the two
  buttons to the one before and the one after; the arrows do the same.

```tsx
<ConfirmDialog open={asking} onOpenChange={setAsking} title={`Delete «${project.name}»?`}
  description="Its tasks are deleted too. This cannot be undone." confirmLabel="Delete the project" onConfirm={remove} />

<Wizard label="Setup" steps={steps} current={step} onCurrentChange={setStep} onFinish={start} finishLabel="Start">
  {(now) => (now.id === 'plan' ? <PlanChoice /> : <WorkspaceName />)}
</Wizard>

<AuthForm mode={mode} onModeChange={setMode} onSubmit={signIn} busy={busy} error={refusal}
  providers={[{ id: 'acme', name: 'Acme', logo: '/logos/acme.svg' }]} onProvider={goOnWith} />

<ContactForm title="Contact support" onSubmit={sendSupportMessage} />
```

A choice among a few options with a line each (a plan, a density) is `ChoiceCards` with a `ChoiceCard` each, whose
`detail` is a fact at the end of its row (a price). `TabsList scroll` is a row of tabs that scrolls sideways under the
finger when they do not fit (the filters of a list on a phone). A `SheetContent` at the foot shows the short bar that
says it is pulled down to close.

## A pile decided one card at a time

`SwipeDeck` shows the first of `items` as a card to decide to one of two sides (`leftLabel`, `rightLabel`: «Skip» and
«Keep», «Refuse» and «Approve»). Three ways, one decision: drag the card past the mark or flick it, press the left or
right arrow with the card in focus, or press one of the two buttons under the deck, which are always there. The deck
keeps nothing: `onSwipe(item, direction)` tells the app, which takes the card out of `items`, and puts it first again
to take the decision back (an Undo in a notice, `Toasts`). The card follows the finger at once; thrown, it leaves with
a movement only with motion on.

```tsx
<SwipeDeck label="Requests to review" items={requests} getKey={(r) => r.id} getLabel={(r) => r.title}
  leftLabel="Refuse" rightLabel="Approve" leftIcon="close" rightIcon="check"
  onSwipe={(request, direction) => decide(request, direction === 'right')}
  empty={<Empty title="All reviewed" />}>
  {(request) => (<><Heading level={3}>{request.title}</Heading><Text as="p">{request.reason}</Text></>)}
</SwipeDeck>
```

## The frame of an app

`AppShell` is one layout with seven regions, after Imago's frame: `titleBar`, `status`, `sidebar`, the content (its
children, a `<main>` with a skip link to it), `inspector`, `actions` and `footer`. An app passes the regions it needs.

The frame measures its own width, not the screen's (`APP_SHELL_STEPS`, Imago's): from 1000px the `Inspector` is docked
and pushes the content, under it a panel over the end of the content, never modal; from 850px the `Sidebar` is whole
(or the rail the user chose), from 620px to 850px a rail, under 620px a drawer. `Sidebar` and `Inspector` read the step
from the frame; the steps are recommended, and an app passes its own with `steps` (0 switches one off);
`useAppShell()` gives the step to the app, which shows its «open the menu» button only where the sidebar is
a drawer. F6 moves the focus to the next region (title bar, sidebar, content, inspector) and
Shift+F6 to the one before, skipping a closed one: the frame does it, with nothing for the app to write.

The `Inspector` lets the rest of the window work beside it, in both forms. A press outside it does not close it (the
person keeps choosing in the list or on the canvas, and typing in the search field, while it shows what is chosen);
opening it does not move the focus: a selection opened it, and the person goes in with Tab, F6 or a press.

| | Docked (1000px or more) | A panel (under 1000px) |
|---|---|---|
| Its button | closes it | closes it |
| Escape, the focus in it | closes it | closes it |
| Escape, the focus in it on a field that holds text, or with a list or a menu open | the field's, the list's | the field's, the list's |
| Escape, the focus elsewhere | not the inspector's: the field's, the app's command | the same |
| A press outside it | nothing | nothing |
| A swipe towards its edge | nothing | closes it |

Closed with the focus in it (a menu or a list it opened counts), it gives the focus back to what last had it outside
the inspector (a dialog or a menu does not count: the row under it does), or to the content when that is gone or
hidden; closed with the focus elsewhere (an app's command closed it), it moves nothing. It gives the focus back in
the same way when it is taken out of the page while open (if the row that had the focus goes in the same change, the
focus is left on nothing: the app then puts it where it wants). What last had the focus is forgotten when the focus
leaves it for nothing (a touch outside any control): closing then gives the focus to the content, not to a field the
person had left. When the control that had the focus in the inspector is removed and leaves the focus nowhere (a
link its own press replaced; seen when the inspector is drawn again), the focus stays in the inspector, on the
inspector itself: Escape still closes it, and Tab goes on from there.

An app that used the `Inspector` before 2026-11-24 meets four changes:

- Escape in a docked inspector's field that holds text (a `SearchField` with a search, an inline edit) stays the
  field's; on an empty field, a button or the inspector's text it closes the inspector, which it did not do docked.
- Escape with the focus outside the panel (a search field of the content, a row) no longer closes the panel. An app
  that wants Escape to close the details from the rest of the window declares it:
  `useCommand({ id: 'close', label: 'Close the details', keys: 'Escape', when: open, run: () => setOpen(false) })`.
  The command runs from a field of the content too (a command's Escape is not left to a field), and never from a
  field of the inspector that holds text, docked or panel: there the registry leaves the key to the field. The key
  itself still goes on: a listener of the app's own on the document hears it, and decides for itself.
- A control of the inspector removed while it has the focus (a «Remove» button, a link its press replaces) leaves the
  focus on the inspector itself, which takes the focus (docked too: a press on its text gives it the focus); an app
  that wants it on the next control focuses that control itself.
- An inspector taken out of the page (`inspector={undefined}`) with the focus in it gives the focus back as on closing.

`Sheet` has `closesOnEscape` for the same need: a function asked at each Esc, whose `false` leaves the sheet open and
the key to what has the focus and to the app's commands. It gets the key event, and it is not asked for an Esc pressed
in an overlay opened above the sheet (a dialog, a menu, a select's list): that overlay closes alone. A field of the sheet
whose list is open (`Combobox`) still asks the sheet first; Android Back closes only the list. Android Back
(`useBackNavigation`) offers the top overlay an Esc too: when a sheet answers `false` and is modal or holds the focus,
Back stays with it and does nothing, so the page under it does not move. The inspector drawn as a drawer closes on
Back with the focus in it, from a field that holds text too: Back leaves the inspector, not the field. A field that
answers Esc itself still does so on the same press (`ToolbarSearch` empties its search).

```tsx
<AppShell
  contentLabel="Messages"
  titleBar={<TitleBar>…</TitleBar>}
  status="Archived «Receipt»"
  sidebar={<Sidebar aria-label="Folders" open={menu} onOpenChange={setMenu}>…</Sidebar>}
  inspector={<Inspector title="Details" open={details} onOpenChange={setDetails}>…</Inspector>}
  actions={<Button>Reply</Button>}
  footer="12 unread"
>
  …the list…
</AppShell>
```

The account at the foot of the sidebar (or at its head) is a `SidebarAccount` (`@acaprino/sigrid/layout`): one button
across the row, with the avatar, the name and a second line in the muted ink (`description`, an address), as wide as
the row up to `end`, the actions that stay buttons of their own beside it (a bell). It is a row of the navigation in
height, padding and inks, and every prop it does not know, with its `ref`, goes to the button, so it is the child of a
`DropdownMenuTrigger asChild` as a `Button` is, and the menu is anchored to it. `end` holds buttons and popovers, not
a `DropdownMenu`: beside the button, it is still drawn in the account's `DropdownMenu` tree, and Ark would make that
menu a submenu of the account's. The rail shows the account avatar with the name as its hint.
In the sidebar's foot the button that shrinks the sidebar (`onCollapsedChange`) is at the end of the account's row,
after `end`, never on a row of its own under the account; on the rail it is under the avatar.
A `SidebarRow` in the footer can supply one compact control through `rail`. Use `railHeader` for a workspace
switcher above the groups. See [A collection on a narrow rail](patterns.md#a-collection-on-a-narrow-rail)
for grouped menus, adaptive search and count indicators. Its words stay on one line and open in place on a tap
or with the focus when they do not fit. For a state that must be read at a glance, such as a lost connection,
wrap them at rest with `<SidebarRow><Text as="div" pre>…</Text></SidebarRow>`.

The account menu starts with a `DropdownMenuHeader`: who it is (`leading`, `title`,
`lines`), in the body's size and normal case, not an item and never focused, and the name of the menu for screen
readers (its title labels the menu, its lines describe it). `DropdownMenuLabel` stays the small capitals over a group
of items.

```tsx
<Sidebar
  aria-label="Main"
  footer={
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarAccount
          name="Giulia Conti"
          description="giulia@example.com"
          end={<Button variant="ghost" size="icon-sm" aria-label="Notifications"><Icon name="notifications" /></Button>}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start">
        <DropdownMenuHeader leading={<Avatar name="Giulia Conti" size="sm" decorative />} title="Giulia Conti" lines={['@giulia', 'giulia@example.com']} />
        <DropdownMenuSeparator />
        <DropdownMenuItem><Icon name="settings" />Settings</DropdownMenuItem>
        <DropdownMenuItem><Icon name="signOut" />Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  }
>
  …the groups…
</Sidebar>
```

## What it exports

`ThemeGallery` displays an app's themes as keyboard-selectable tiles. Each tile previews its theme in the active scheme and tone. Pass `selected={null}` and a `custom` choice to mark a user-defined palette. The app supplies the labels and handles preference storage.

`Logo` is a small square picture of a thing that has one of its own: the logo of a service, a framework, a library.
`src` is the address of an SVG or a PNG the app serves; the picture is whole in a box of 16px (`size="sm"`, the default),
20px (`"md"`) or 44px (`"lg"`, at the head of a card), with no border and no ground, and is never recoloured (the same in light and in dark). `icon` is drawn
in the box while the picture loads and when it fails (without it the box is empty), and the box never changes size.
`name` is its accessible name; without it, or with `decorative`, it is hidden from screen readers, as it should be
beside the written name. It goes where an icon goes (`ItemRow leading`, `NavItem icon`, beside a name in a
`DescriptionList` or a `Cluster`), and a `TreeNode` and a `GraphNode` draw it from their `image`, with their `icon` as
the fallback. A logo is content: the icons of the interface (an action, a kind of thing, a place) stay Sigrid's one
set, `Icon` (R6), and no logo stands in for one.

```tsx
<ItemRow title="PostgreSQL" description="Database" leading={<Logo src="/logos/postgresql.svg" icon="layers" />} />
<Cluster><Logo src="/logos/react.svg" name="React" size="md" /><Text>19.1</Text></Cluster>
<Tree aria-label="Services" nodes={[{ id: 'db', name: 'Database', icon: 'layers', image: '/logos/postgresql.svg' }]} />
```

Each name is exported by one entry, the one of its level (`agents/catalog.json` lists every name of every entry; the
list below goes by what a part is for, and names parts of every level):

- `.`: the ground, with nothing that draws: the theme engine and catalog, the colour palette, the density, `cn`, the
  words (`WordsProvider`), the Motion loader (`MotionProvider`), the direction of writing (`DirectionProvider`),
  Markdown as data, drop payloads, media queries and overlay layers.
- `/primitives`: `Button`, `Input`, `Textarea`, `Checkbox`, `Select`, `Switch`, `Slider`, `NumberField`, `RadioGroup*`,
  `ToggleGroup*`, `Tabs*`, `Sheet*`, `DialogRoot`/`Dialog*` parts, `DropdownMenu*`, `Popover*`, `Tooltip`, `Kbd`,
  `Badge`, `Count`, `LevelMeter`, `Waveform`, `Avatar`, `Logo`, `Progress*`, `Table*`, `Card`, `Picture`, `Heading`, `Dot`, `Swatches`, `Separator`, `Thumbnail`, `Icon`, and
  the layout parts (`Column`, `Cluster`, `Split`, `Grid`, `Cell`, `Spacer`, `Section`, `ScrollArea`, `Page`, `Text`).
- `/components`: `FormField`, `InputGroup*`, `SearchField`, `Combobox`, `Calendar`, `DateField` and its kin,
  `DurationField`, `ChipsInput`, `ColorFan`, `ColorPicker`, `CopyButton`, `Disclosure`, `Note`, `Empty`, `Steps`, `ItemList`/`ItemRow`,
  `DescriptionList`, `DayStrip`, `SettingRow`, `OverflowList`, `FileDrop`, `HtmlFileViewer`, `Dialog`, `ConfirmDialog`, `ContextMenu`, `Toasts`, `InlineMarkdown`/`MarkdownBlocks`
  (with fenced code), and of a conversation `Conversation`, `PromptInput`, `Message`, `Suggestions`, `Reasoning`,
  `ChainOfThought`, `ToolCall`, `PermissionRequest`, `Inquiry`, `formatInquiryAnswer`, `ActionChecklist`,
  `ArtifactCard`, `ActionReceipt` and `ChangeSummary`.
  AI and document tools include `ModelSelector`, `ContextMeter`, `ContextPicker`, `PromptTemplate`,
  `ResponseBranches`, `ResponseFeedback`, `TokenAlternatives`, `Citation`, `CitedAnswer`, `SourceList`,
  `SourceExcerpt`, `DocumentSearch`, `TextDiff`, `ExtractionField`, `RedactionPreview` and `redactText`.
- `/layout`: `AppShell`, `FrameShell`, `ThemeShell`, `Inspector`, `TitleBar`, `PageHead`, `WindowControls`, `Toolbar*`, `Sidebar*`, `SidebarRow`, `SidebarAccount`,
  `DrawerButton`, `NavList`/`NavItem`, `NavDock`, `NavStrip`, `PlaceSwitcher`, `FullscreenMenu`, `Breadcrumbs`, `HistoryButtons`,
  `Menubar`, `AppMenu`, `ToolRail`, `Ribbon`, `SelectionToolbar`, `Panel`, `ContentSplit`, `SplitPane`, `MultiPane` (`solveMultiPane`).
- `/assemblies`: `CommandPalette`, `CommandsProvider` and `KeyHints`, `useSchemeCommands`, `AuthForm`, `ContactForm`, `Wizard`,
  `Lightbox`, `Chat`, `ResponseStream`, `MatchReview`, `DocumentAssistant`, `searchPassages`, `RevisionReview`, `applyDocumentEdits`, `ExtractionReview`, `RedactionReview`,
  `LinesComposer`, `AgentSteering`, `AgentTrail`, `AgentHandoff`, `TraceWaterfall`, `RunTimeline`, `DecisionInbox`, `AudioPlayer`, `TurntablePlayer`, `Transcript`, `Dictation` and `useDictation`, `VoiceRecorder` and `useVoiceRecorder`, `SwipeDeck`, `Tree`, `AttachmentsSection`, `ArtCraftDocument`, `AttachmentViewer` (`sheet` overlay or `inline` pane with `ref` scroll-sync handle and header `tools`), the look settings, `ThemeGallery`,
  `ColorMatch`.

- `/page-audit` supplies `auditPage`, `RULES` and the report types for [rendered-state tests](checks.md#the-page-as-drawn).

What the parts are, whatever their entry: the primitives (`Button`, `Input`, `Textarea`,
  `Checkbox`, `Select`, `Sheet*`, `DialogRoot`/`Dialog*`, `DropdownMenu*`, `Popover*`, `RadioGroup*`, `ToggleGroup*`,
  `Tooltip`, `Kbd`, `Empty`, `Badge`, `Logo` (below), `Calendar`, `DateRangeField`, `Switch`, `Tabs*`, `FormField`, `Count`, `Steps`, `Progress`/`ProgressRing`/`ProgressSegments`, `NavList`/`NavItem`, the layout parts (`Column` (with `fill`: as tall as its region, so a part of it that fills takes what the others leave), `Cluster`, `Split`, `Grid`, `Spacer`, `Section`, `ScrollArea`, `Page` (with `fit`: one screen exactly), `Text`: every space a step of the scale, no class or style taken, so an app writes none), the parts a screen is composed of beside them (`Card`, a group on a surface of its own, raised or on the quiet fill; `Heading`, the title of a page, a section, a card or a group; `Dot`, a colour or a state as an 8px dot; `Separator`, a hairline between groups; `DescriptionList`, the facts of one thing as names and values; `SettingRow`, a choice of a settings page; `SidebarRow`, a row of the sidebar's head or foot; `SidebarAccount`, the account there, one button across the row that opens its menu; `DrawerButton`, the button that opens the sidebar where it is a drawer), `Sidebar`/`SidebarGroup`, `Toolbar*`, `TitleBar`, `WindowControls`, `AppShell`, `Inspector`, `CommandPalette` with its registry (`CommandsProvider`, `useCommand`, `useCommands`), `ItemList`/`ItemRow` (with `control`, one control beside the row's button: a task one ticks and opens; and `facts`, the short facts under its title), `ContentSplit` (two panes in the content: a column with the list, the thing chosen beside it, one at a time where the two do not fit), `SplitPane` (the same two panes with a divider the person moves: pointer, arrows, Home and End, a double press to put it back; the size is kept by the app or under a `storageKey`), `MultiPane` (`1..N` vertical columns with hairline splitters, priority-ordered responsive collapse to rails/drawers, and `F6` region cycling), `Tree` (nested rows, below), `Note` (a message that stays in the page, in four tones, below), `OverflowList` (one line of details: what does not fit is cut from the end and counted, «+2»), `Table`/`TableRow`/`TableCell` and the other parts of a table, `Slider`, `SearchField`, `Disclosure` (one row that opens in place what few people need), `CopyButton` (it copies a text and says so in place: a check and «Copied» for two seconds), `InputGroup` with `InputGroupText` and `InputGroupButton` (a field with words, an icon or a small button inside its border), `Combobox`, `Avatar`, `FrameSurface` (a box that shows the pictures an app pushes to it, JPEG bytes or bitmaps, whole or letterboxed, and tells the app its size once it holds still and the pointer, wheel, keys and paste on it, with the point in the picture)), the surfaces (`Dialog`, with `width` `md`, `lg` or `xl` for a centred window that needs more room than a name or a confirmation, `Toasts`), `PortalContainerProvider`
  (where overlays mount for part of an app drawn in another document), `DirectionProvider` (the direction of writing
  of the Ark-based parts outside an `AppShell`, which follows the page's `<html dir>` by itself), the generic fields and helpers (`DateField`, `DurationField`, `ChipsInput`, `Swatches`, `ColorFan`, `ColorPicker`, `AttachmentsSection`,
  `AttachmentViewer`, `Thumbnail`, Markdown, drop payloads, media queries, overlay layers), the parts of a conversation
  (`Conversation`, `Message`, `ResponseStream`, `PromptInput`, `Suggestions`, `Reasoning`, `ToolCall`), `SwipeDeck`, and the Motion loader.
  Where a piece needs an app's word or default, it takes a parameter (`Select`'s `renderMark`, the date fields'
  `placeholder`, `AttachmentsSection`'s `textNotice`).
- Optional entries, each on a library that an app loads only if it imports the entry (the versions are
  pinned and listed in `THIRD_PARTY.md`; the form, the words and the rules are the toolkit's):
  - `./table`: `DataTable`, on TanStack Table and TanStack Virtual. Columns say their heading, their cell and the
    value they sort by; a press on a heading sorts up, then down, then puts the rows back (`aria-sort`). One row can
    be chosen (`current`, `onRowPress`): the rows are one Tab stop, which follows the focus (the check and the caret
    of a row are not Tab stops of their own, and give the focus back to the row); the arrows, Home and End
    move among them; a press on a control inside a cell (a button, a link, a field) is that control's, not the
    row's. With `virtual` only the rows in sight are in the page (and the row that has the focus, while the focus is in
    the table), and Home and End still reach the ends of the data; the box keeps a row it scrolls to clear of the
    headings that stay in sight. A table in a raised card says `surface="raised"`, so those headings cover the rows in the card's colour.
    The columns a person sets: `resizable` puts a handle at the end of each heading, which is dragged, moved with the
    arrows (16px, 64px with Shift, Home and End for the least and the most) and pressed twice to fit the column to what
    it holds; the first width makes the table one laid out by its columns, where a cell cuts what does not fit on one
    line and a table wider than its box scrolls sideways. `columnWidths` and `onColumnWidthsChange` hold the widths
    when the app keeps them, and an empty record is the table laid out by its content again; a column says `minWidth`,
    `maxWidth` and `resizable: false`. `hiddenColumns` takes columns out of sight and `DataTableColumnsMenu` is the
    menu of checks for them, which the app puts in its own bar (`hideable: false` keeps a column in). `pinFirst` keeps
    the first column, and the checks before it, in sight while the table scrolls sideways; what the keyboard reaches in
    the other columns is brought in sight beside them, not under them.
    A tree with a choice, for a list of things to clean up or a folder with what is in it: `rowLevel` (1 is the
    first) indents the first cell and gives `aria-level`; `rowOpen` and `onRowOpenChange` fold a row that holds
    others (a caret, `aria-expanded`, Right opens and goes in, Left closes and goes out to the row that holds it, swapped
    where the text runs from the right); `isGroupRow` and `groupCell` make a row a group, one cell across
    the columns that stays under the headings while its rows scroll (with `virtual` too: the heading of the group in
    sight stays in the page); [`selection`](#selecting-a-range-of-rows) adds a column of checks
    (`isSelected` says `true`, `false` or `'mixed'`, which the check says as «mixed») and in the heading the one that chooses all; Space on a row ticks it. With any of the first
    three the table is a `treegrid` (each row says its level and its place among its siblings); the app puts in `rows` only the rows in sight, in the order it wants:
    a press on a heading in a tree is heard (`onSortChange`, `aria-sort`) but the rows are not sorted, so no child leaves its
    parent (`manualSort` asks the same of any table). A column's `header` can be a
    part that says something (give `label` for its name as text; never a control: the check that chooses all is
    `selection.onSelectAll`). Except for Escape during range selection, `onRowKeyDown` gets the first chance at row keys.
    `preventDefault()` keeps the table from taking it too; PageUp and PageDown move by a page. `containerRef`
    is the box that scrolls. Make `columns` once (outside the component, or with `useMemo`): a new array at every
    paint sorts again. Filter the rows before passing them to `DataTable`. Use `pinFirst` to keep the first
    column in view. For more complex pinning an app drives TanStack Table itself and draws it with `Table` and
    its parts, which are primitives (`@acaprino/sigrid/primitives`).
  - `./virtual`: `VirtualList`, on TanStack Virtual: a long list of `ItemRow`s of which only the ones in sight are
    drawn. It measures a row as it is drawn (any density, a finger's 44px) and still tells screen readers how many
    items there are and where each one is. Each place gives one row, never none. With `fill` it is as tall as the
    region that holds it, with `pad` the room around its rows. With `variable` every row is measured, for rows of
    different heights. `VirtualConversation` is `Conversation` for a long thread (ten thousand turns of any height):
    the same log, opening at the end (the last messages are drawn at the first paint) and following the newest message while the reader is there, with the button
    back when not; the app gives `count` and a function that draws the turn at a place. With a `rowKey` the place of
    a reader who is away from the end is kept when messages come in before it or the thread is read again; `ref`
    (`scrollToEnd`, `scrollToStart`, `scrollToIndex`) and `containerRef` (the box that scrolls) are the app's way in.
  - `./reorder`: `ReorderList` and `moveItem`, on dnd-kit: a list put in order by the handle of each row, with the
    pointer, a finger or the keyboard (Space, arrows, Space; Escape puts it back), announced in the app's words.
    While a row is taken Escape is the list's, so a dialog or a sheet around it stays open. It brings no Motion.
  - `./widget-grid`: `WidgetGrid` and `sizeForSpan`, on Motion, which this entry loads with it (an app that only
    puts a list in order takes `./reorder` and does not pay for it). `WidgetGrid` arranges dashboard cards directly on a 6-column grid (2 columns under 576px) with spring physics,
    3D lift/tilt, cutting-mat slot guides and spotlight dimming. Pass ordered `items` with a stable `id`, a `title`,
    and a `span` of 2 to 6 columns (or a `size` of `small`, `medium` or `large`). Draw the body with
    `renderItem(item, size)`, where `size` is `sizeForSpan(span, narrow)` and cross-fades across breakpoints.
    Supply `onLayoutChange` to enable direct drag from the grip handle or a 350 ms press-and-hold, live corner
    resizing, and full keyboard reorder/resize (Space, arrows, Escape). Omit `onLayoutChange` for a fixed dashboard.
  - `./avatar-picker` exports `AvatarPicker`, `avatarSeed` and `GeneratedAvatar`. The picker generates five local
    portraits from a display name. Save the seed from `onComplete` and pass it to `GeneratedAvatar` to show the chosen face.
    The [Kokonut UI reference and licence](../THIRD_PARTY.md#kokonut-ui-design-reference) credit its artwork and gestures.
  - `SaveStatus` from `./components` displays `unsaved`, `saving`, `saved` or `failed` beside a document.
    `onRetry` lets the person retry a failed write. The app owns persistence.
  - `RichTextField suggestReplacement` previews a plain-text correction to a selection within a paragraph.
    Accept applies it as one undoable edit. Editing the document or closing the review cancels a pending proposal.
  - `./rich-text`: `RichTextField`, on TipTap: bold, italic, underline, two kinds of list, a quote, undo and redo,
    with the toolkit's `Toolbar` above the text. The value is HTML, in which a run of spaces is written with
    non-breaking ones, as HTML would squeeze it; it sits in a `FormField` as any control. A value that comes from
    outside (another draft) takes the place of the text and is not a step of the undo; a value of its own that the
    app hands back late (a store, a round trip to a native side) is known as its own, so the app may keep the value
    wherever it likes.
  - `RichTextEditor` edits HTML or Markdown visually. Its HTML writes a run of spaces the same way.
    For a message body, use
    `<RichTextEditor aria-label="Message body" toolbarItems={EMAIL_EDITOR_TOOLBAR} toolbarViewMode="multiRow" hideInlineToolbar />`.
    Both exports come from `@acaprino/sigrid/rich-text`. The app still owns the draft and sends the message.
    Subscript and superscript also have keys (Ctrl+=, Ctrl+Shift+=), which work only where the toolbar offers the tool.
    The **Paste format** tool (`'pasteFormat'` in a custom toolbar) sets how subsequent pastes work in this editor.
    Keep the original formatting, clean visual styles while preserving structure, insert only text, or ask on
    each formatted paste. Escape cancels the choice. A fixed `pasteFormat` prop replaces this choice in the visual
    pane. The compact `RichTextField` and `EmailComposer` offer the same tool within their smaller formatting set.
    Source panes start with literal text. In split view the tool follows the last pane focused. Markdown source
    and `MarkdownDocument` can convert clipboard HTML to Markdown. Image files retain their normal upload path.

  - `./graph` exports [Diagram](diagrams.md), `DIAGRAM_TYPES`, `validateDiagram`, `diagramPlugin` and
    `createDiagramPlugin` (`DiagramPluginOptions`).
    Use `Diagram` for UML, C4, DAG, DFD and generic graph notation from nodes and edges. Its graph view uses
    the same stylesheet and controls as `GraphCanvas`. Its handle exports SVG and PNG.
    For `Chat`, `MarkdownBlocks` or `MarkdownDocument`, import `diagramPlugin` (or `createDiagramPlugin`) and omit
    the canvas stylesheet: by default it includes zoom controls, a raw JSON source toggle and SVG/PNG export (or
    `onExport`) with zero React Flow imports; pass `{ diagram: Diagram, interactive: true }` to opt into interactive
    graph exploration (which requires `./graph.css`). See [21 valid examples](../agents/diagrams.md) and
    [input limits](diagrams.md#markdown-and-coding-agents).
  - `./graph` (with the stylesheet `./graph.css`): `GraphCanvas`, on React Flow for the canvas and dagre for the
    places. A graph of things and what joins them, laid out by itself in ranks (`direction="right"` or `"down"`) or
    drawn where the app laid it out (below), to
    move over (pan, zoom, fit, a small map with `minimap`, a field that finds a thing with `search`), to examine (the
    chosen thing has the selection tint, what is joined to it stays and the rest is dimmed; the app shows its details
    where it likes), to open and close (a thing with others hanging from it has an arrow, and closed it says how
    many it hides) and, with `editable`, to draw: the plus hangs a new thing, a drag between two handles joins them,
    Delete takes one away, each asked of the app with `onChange`. The keyboard is the one of a tree and the things
    are one Tab stop; a screen reader hears a tree. With `model="graph"` the lines are relations (calls, imports,
    data) and not «hangs from»: nothing closes, no thing has an arrow and every one is in sight (`collapsed` and
    `defaultCollapsed` are the tree mode's). The arrows follow the lines: with `direction="right"` Right goes along
    a thing's first line out and Left back along its first line in, while Down and Up go through the things in the
    order given; with `direction="down"` the axes swap (Down along the first line out, Up back along the first line
    in, Right and Left through the order). Home and End reach the first and the last, Enter chooses; from the → of a
    thing the arrows, Home and End move as from the thing. Opening is the app's, and only for the things it says it
    opens: a thing with an `openLabel` («Open Orders», the name of its → and of the action) has a → button, and a
    double press on it or its → calls `onOpen(id)`, once. Without `onOpen`, or on a thing without `openLabel`, there
    is no → and nothing opens; the → of the thing that has the Tab stop is the next Tab stop. A screen reader hears a
    group named by the app and called a graph (`aria-roledescription`, the word `graph.roleDescription`), whose things
    are buttons named by their name and second line, described by where their lines lead and come from («leads to
    Store, Mail · comes from Gateway», the words `graph.leadsTo` and `graph.comesFrom`), the chosen one
    `aria-current`. With `editable` the plus of the chosen thing (the first of several) adds one after it
    (`graph.addAfter`). With a finger the → and the plus are 44px. In both modes + (or =, the same key without Shift), − and 0 zoom in, out and fit, as
    the buttons do. Only what is in the view is drawn; the layout is done again at each change (about 30 ms for 200
    things in sight, 200 ms for a thousand). In the tree mode a larger graph starts with its branches closed
    (`defaultCollapsed`). In the graph mode every thing is always in sight, so the whole graph is laid out again
    whenever the app passes new nodes or edges or another `direction` (choosing a thing or moving the focus lays out
    nothing): a graph of thousands of things costs most of a second at each change, so show a part of it (the scope
    the user opened). An app that lays the graph out itself (a layout engine of its own, such as ELK in a worker, or
    by hand) gives each thing its place, `x` and `y` (the top left corner of its box, in px), and may give its size,
    `width` and `height` (by default 208 wide and 44 tall, 56 with a second line); a line may carry its route,
    `points`, from its start to its end (a layout's start point, bends and end point; `null` is no route). In both
    modes the things are drawn there at that size, a line with two points or more follows its route in straight
    pieces, the others go from side to side, and the canvas lays nothing out; `direction` still says which way the
    arrows follow the lines and which sides a line without a route leaves and reaches, so pass the direction the app
    laid out in. All or nothing: the places are read
    only when every thing has an `x` and a `y`; when one has none (a thing just added with the plus) dagre places them
    all, at the sizes given, and no line follows a route, until the app places it. `layoutKey` names the layout the
    places come from (as the app tells one from another: the direction, the things and the lines it laid out): when
    it changes, the view fits the whole graph again once the new places are drawn, and a draw on the same key
    (another choice, new flags, the same places) keeps the view where the user moved it, and so does a change of the
    box's size (a view nobody moved is fitted again, unless a thing is chosen: then the view always stays, so the
    inspector that a first press opens moves nothing under the second press). Pass the new key with the new places.
    Without it the view is fitted at the first paint and whenever the box changes size. `visibleGraph` and
    `layoutGraph` are exported for
    an app that draws the same graph another way (a list, a print).
    - Two kinds of line. A `GraphEdge` is `{ from, to }` and `to` hangs from `from` (`kind: 'child'`, the default):
      these lines alone make the tree, what opens and closes, what a closed thing hides, the ranks and the keys. With
      `kind: 'link'` the line joins two things without any of that (one waits for the other, refers to it, never goes
      with it) and is drawn while both ends are in sight. Any line may have `label` (words in its middle: keep them
      short, the gap between two ranks is 56 px), `style` (`solid`, `dashed`, `dotted`), `tone` (`default`, `accent`,
      which is also thicker, `warning`, `destructive`: the theme's, at 3:1 or more on the canvas) and `directed` (an
      arrowhead at `to`; a `link` has one unless `false`, a `child` line none unless `true`). What a kind of line
      means is told by its dash and its words, never by its colour alone. Screen readers hear a thing's `link` lines
      in its description («waits for, to Screens»); the lines themselves are not read twice.
    - Lines the person chooses. With `onSelectEdge` a press on a line or on its words chooses it (the press is taken
      12px from the line on each side, 22px with a finger), and the app keeps it in `selectedEdge`: the line's name,
      which is the edge's `id` (give one to every edge; an edge without one is named by its ends, `from→to`). The
      chosen line is in the accent (a tone of its own stays) and thicker than any other, with its words. One choice at
      a time: the canvas asks to give up the line when a thing is chosen, the things when a line is, both at a press
      on the ground. From the keyboard the lines are one Tab stop after the things': the arrows go from line to line
      in the order of the edges, Home and End to the ends, Enter or Space chooses, Escape gives the choice up, and
      with `editable` Delete takes the line away (the chosen line is also the one Delete takes from anywhere on the
      canvas). Each line is then a button named by its two things and its words («Client to Server, 2 calls», the
      word `graph.lineName`), the chosen one `aria-current`, with the focus ring of every control around it. Without
      `onSelectEdge` no line takes a press or the focus, and `selectedEdge` alone only marks a line.
    - What the app marks on its things and lines. `selected` takes one id or several, for an app that draws one of
      its things as several (an entity in each place it is): each has the selection tint and what is joined to any of
      them stays. One of them is the choice, the first in the order of the things: it holds the Tab stop, it alone is
      heard chosen (`aria-selected` in the tree, `aria-current` in the graph mode; the tree is not multiselectable,
      since the user chooses one) and, with `editable`, it alone has the plus (one clear action); the others say in
      their description that they are chosen with it («chosen with Ledger», the word `graph.chosenToo`). `onSelect`
      still gets the one thing the user chooses. The ids are read by what they are, so a new list of the same ids at
      every draw draws nothing again. A node's `image` is a picture of the thing where it has one of its own (the
      logo of a service, of a framework, of a library): the address of an SVG or a PNG the app serves, drawn before
      the name in the icon's place, 16px and whole. It is content, not an icon of the interface: the icons of the
      interface stay Sigrid's one set (`icon`), and an app draws no logo as one. It says nothing to screen readers
      (the name does), and while it loads or when it fails the `icon` (or the dot) is drawn in the same 16px, so
      nothing shifts: give both. The title of an open group shows it the same way. A node with `external: true` says «external» after its name, 12px in the muted
      ink (on the selection tint, as the line under the name is; the word `graph.external`), and in its name, never
      with a dashed border (R4); in a narrow box the name keeps 64px and the word is cut first. In the graph mode a
      node's `hiddenCount` (read above 0) is how many things the app keeps out of sight in it (a group it has not
      opened): the count at its end, as a closed thing of the tree shows it, and in its name («Orders, hides 12», the
      word `graph.hides`); the tree mode counts what a closed thing hides by itself. An edge with
      `labelShown: 'chosen'` draws its words only while one of its two things is chosen or has the keyboard focus
      (the arrows move it), or while the line is the path's (`always`, the default, draws them always); either way
      they are heard in the description of its things. Words are drawn on their line only where they have room, over
      no thing and over no other words; the others are listed under the view's buttons, each with a sample of its line
      and the two things it joins («Client → Server»). No room is made for words, so choosing a thing moves nothing;
      an app that wants them on the lines keeps them short, or lays its ranks further apart.
    - Two edges between the same two things. An edge with an `id` is always a line of its own (React Flow's id
      too): two such edges are two lines, each with its words, and with `editable` taking one away takes that edge
      alone. An edge without an `id` is named by its two ends, and a second one by a number after them, unless it is
      an exact copy (the same ends, `kind`, `label`, `labelShown`, `style`, `tone`, `directed` and `path`, and no `points`):
      copies are one line, said once, and taking that line away takes them all. Without the app's routes, two lines
      or more between the same two things are drawn side by side, 20px apart (from three on, within 16px of the
      middle of the sides, so closer), each bending at its own place, so the lines and their words do not lie on each
      other; with the app's routes (`points`) each follows its own.
    - `steps`, a `Map` from a thing's id to its step numbers, numbers a path through the graph (the steps of a plan,
      the answer to a question): each thing on it has the selection tint, its numbers in small dots and in its name
      («Copy, step 2»); of the lines between two of them, the first in the order of the edges is the path's (an app
      that wants another one there gives it first): 2px, in the accent, or in its own `tone` when it has one (a
      `warning` stays a warning); the others between the same two things stay as they are. What is neither on the
      path nor joined to it is dimmed (the field's finds come first, then the chosen thing and the path together).
      When the things on the path change, what hides one of them opens, through `onCollapsedChange` when the app
      keeps `collapsed`; the user may close it again. A thing with more than two steps shows the first and how many
      more («1 +3», the word `graph.moreSteps`), and all of them in its name. An app that knows which lines are the
      path's says so: when any edge has `path: true`, those lines alone are the path's and every other line is dimmed
      as off the path (the first-line rule is then not applied).
    - The view is fitted at the first paint (on the path when there is one), again whenever the box changes size (with
      a `layoutKey`, a view the user moved stays as it is, panned only by what keeps the chosen thing in the box), and
      with the button. A fit respects `minFitZoom` (default 0.8), keeps names at least 12px and touch targets at
      least 24px tall. A large graph starts at the first thing to read. Canvas edges fall between things where
      possible. A `ref` gives the app `focus(ids, { padding })` (opening what hides them), `fit()` and `zoomTo(scale)`.
      Manual zoom goes down to 0.2. With enlarged root text, boxes and routes grow together. Keep the same
      coordinates in the app, including the places received by `onMove`. Hiding `search` suspends its filter
      until the field returns.
    - The keyboard and what is not drawn. Only the things in the view are drawn, so an arrow towards a thing out of it
      moves the view to that thing, which takes the focus as it is drawn. The Tab stop follows the focus, then the
      choice, as ever; after the person moved the view, if the thing that holds it is out of the view (and so not
      drawn), the first thing in the view stands in for it, by its tabindex alone: the focus, the choice and the view
      stay as they are. With no thing in the view there is no stand-in. When the thing that has the focus leaves the
      graph, the focus goes to the Tab stop, not to the page.
    - What changed for a canvas that passes none of the new props (5.1): a thing with more than two steps shows the
      first and «+N»; the focus of a thing that leaves the graph goes to the Tab stop; a thing in the view stands in
      for a Tab stop that is out of it; an arrow towards a thing out of the view moves the view to it; with a
      `layoutKey` and a thing chosen, a change of the box's size no longer fits the view again; a thing that is the
      same from one draw to the next is handed to React Flow as the object it has, with what it measured, so it is
      not measured or drawn again. And under a `MotionProvider animated` a canvas now moves as the other parts do (the
      view goes where a button, a key, `fit`, `focus` or `zoomTo` sends it over the `graph` duration, the things glide when a branch
      opens or closes); `animated={false}` on the canvas keeps it still. Nothing else.
    - Groups opened in place (the graph mode). `onOpen` goes into a thing: the app shows something else. `onToggle`
      opens a group where it is, with the rest of the graph still in sight. A node with `open: false` is a group not
      opened: a thing as the others, with a button that opens it («Open Orders», the word `graph.open`; a double
      press does the same when the thing has no `openLabel`). With `open: true` it is a frame: its title (the icon or
      picture, the name, the second line, the count of what it holds), a button that closes it («Close Orders»,
      `graph.close`, 44px with a finger), a line around it and a quiet fill, no shadow (R4), under the things and the
      lines. Both buttons call `onToggle(id)`, and the app passes the node with the other `open`. A node whose `group`
      is the id of an open group is drawn in that frame and moves with it; a `group` that names no open group is not
      read. With the app's places, the `x` and `y` of a thing in a group are from the top left corner of the group
      (what a nested layout such as ELK answers, and what React Flow's `parentId` takes), the group has the `width`
      and `height` of its frame, whose first 44px are the title, and the routes (`points`) stay in the canvas's own px
      (add the corners of the groups the route is in). Without the app's places the canvas lays each open group out by
      itself (dagre, the innermost first) and then the group as one box among the others; a line that crosses a
      frame is drawn from thing to thing. Give a thing one of the two ways to open; with both, the arrow that opens in
      place comes before the → that goes in. A screen reader hears the frame as a group named by its name and count
      («Orders, open, holds 3», `graph.holds`) that owns what it holds, the title as a button that is expanded, and
      each thing in it described as «in Orders» (`graph.inGroup`). The arrow that follows the lines goes from the
      title into the group's first thing, and the one that goes back, from a thing no line leads to, goes out to the
      title; the frame's button is the next Tab stop after its title. The tree mode reads neither `open` nor `group`.
    - Things that move. With `movable` the person drags a thing (React Flow's own drag, after 4px, so a press or a
      pan that starts on a thing is not one; with a finger a drag on a thing moves it and a drag on the ground moves
      the view) or presses Alt and an arrow on the thing that has the focus, 16px a step (said in each thing's
      description, `graph.moveKeys`, and as it happens, `graph.moved`): a drag is never the only way. The canvas keeps
      the place by itself until `layoutKey` changes or the person presses «Reset the layout» (`graph.resetLayout`), a
      button that is among the view's only while something was moved, at their start, so the others stay where they
      are (R14). `onMove(id, { x, y })` tells an app that keeps the places too, in the terms of the node's `x` and `y`.
      An open group is dragged by its title and takes what it holds with it (the ground of its frame takes no press:
      a drag there moves the view, as on the canvas); a thing in a group stays in it, under its title; a line to a
      thing that is dragged or was moved leaves the app's route and goes from side to side, so it follows the thing.
      A thing moved with the keys past the edge of the view takes the view with it. Going to another layout forgets
      the moves for good. When the reset button goes away under the focus, the focus goes to the next button of the row.
    - Motion. With `animated` (or a `MotionProvider animated` around it), and never with reduced motion: after a
      gesture that changes the places the things glide to them over the `graph` duration on the selected movement curve, the lines
      are hidden meanwhile and drawn again at the end, together with what is new (a group just opened and what it
      holds), and the view goes where a gesture sends it (the buttons, the keys, `fit`, `focus`, `zoomTo`) in the same
      time. What counts as a gesture: the canvas's own (a group opened or closed with its button, the reset) that new
      places follow within a second, and a press or a key in the canvas that a new `layoutKey` follows within a second
      (a layout that takes longer in a worker jumps). The same places in a new object are no new places. So an app asks for the glide by answering the gesture; a new layout or
      new places it pushes by itself (its data changed) jump, and so does that layout's fit. Nothing moves at the first
      paint, while a thing is dragged or at a change of the box's size. The separate [loop movement](motion.md#transitions-by-component)
      applies to running lines only.
    - Its height. The box is 384px tall. With `fill` it is as tall as the region that holds it, as `VirtualList fill`
      is, and gives way with it: the content of the `AppShell`, a pane of a `ContentSplit`, the body of a `Page fit`.
      With other parts over or under it (a row of filters, its key) it takes the height they leave, in the body of a
      `Page fit` or in a `Column fill`, the pile that is as tall as its region. It is never under 224px (232px with a
      finger; a control and 188px, so it follows the density), where the field and the small map are both whole. A
      region too short for that and for the parts beside it scrolls, and the canvas covers nothing that follows: a
      `Column fill` with a canvas in it is never shorter than what its parts need (unless one of them scrolls by itself,
      a list, a tree, a split, a panel, a `ScrollArea`: it gives way as ever). In a plain `Column`, as tall as its
      parts, and in a `Page` that does not fit, there is no height to take and `fill` gives the floor alone: use a
      `Column fill` or a `Page fit`, or leave `fill` out (384px).
    - The key. `GraphLegend` shows the [kinds of things and lines](patterns.md#a-diagram-read-at-a-glance)
      under the canvas. Give the list an `aria-label`. Each entry has a `label` and an optional `count`. Zero
      hides the count. Use `thing: true` and the matching `icon` for a thing or area. Use `style`, `tone` and
      `flow` for a line. Each can take a palette `color`. The key shows the running dot even with motion off.
    - The entry needs React 19: React Flow's compiled code takes `react/compiler-runtime` from the app, as every
      entry of `dist` takes `react` (each is an ES module with no `require`).

  - `./dock`: `Dock`, on Dockview, with `DockTab`, `DockGroupActions`, `dockTabMenu`, `isDockLayout`,
    `restoreDockLayout`, `useDockPanelVisible`, `useDockTitle` and the types of Dockview an app writes its panels with
    (see «A dock of panels»). Dockview's stylesheet and the toolkit's look of it are carried by the part: no CSS to import.

  - `./terminal`: `Terminal`, on xterm.js (and its fit addon), and `OverviewStrip`, the lines of a terminal in miniature.
    xterm's own stylesheet is carried by the part and put in the page once, so the app imports no CSS. The colours are
    read from the tokens as they resolve where the terminal is (xterm cannot take `var()`): the ground (`paper`), the
    ink, the cursor (the accent), the selection (`selected`), black and white (the page's `paper-2` and `ink-soft`, so a
    program that writes black on a coloured cell or white text is readable in either scheme) and the six colours of ANSI
    from the twelve steps of a tint (`hueScale`: red, green, amber for yellow, blue, magenta and teal for cyan, at the
    text step, so each holds 4.5:1 on the ground; bright is the pale step in dark and the livelier one in light; `tone`
    moves them, Vivid by default); all of it is read again when the page's look changes (the root's variables and its
    theme, scheme, density and font attributes, or the system's scheme), and the font is `--font-mono` at the size of
    code (`--text-xs`). `readOnly` takes no input and draws no cursor; `transparent` leaves the ground clear for a
    glass window. The program is the app's: `ref.write(data, done)`, `focus`, `blur`, `fit()` (at once; the size, or
    null while the box has none), `clear`, `reset`, `scrollToBottom`, `scrollToLine`, `scrollLines`, `getSelection`,
    `select`, `clearSelection`, `paste`, `size`, `buffer` (the lines, live: `length`, `viewportY`, `rows`, `cols`,
    `line(i)`) and `terminal` (xterm's own, for what the toolkit does not cover). `onData(data)` is what the person typed
    or pasted; `onResize(cols, rows)` comes at the first fit and at every change (never twice for the same size), so
    the app can size the pseudo-terminal. The box is fitted by itself (a `ResizeObserver`, once a frame). A `ref` is
    read, a callback is never a reason to make the terminal again: they are read when they are needed.
    - Keys. The terminal keeps every key that can go to the program and stops it there, even with the screen reader's
      view on, which would let it through to the page. The keys the app keeps for its commands are named by
      `appKeys(event)`: for those the terminal does nothing and does not stop the key, so it reaches the document and
      `CommandsProvider` runs it. Do not name the terminal in `ownKeysIn` for that: `ownKeysIn` makes the app's commands
      stand aside there, those of `appKeys` too. The paste keys (Ctrl or Command V, Shift Insert) are always the
      browser's, so the text comes as a paste and not as a key.
    - Links. An address of the text (`findWebLinks`: `http://` and `https://`, without the punctuation of the
      sentence, and an address cut by the right edge is one link) or a hyperlink the program wrote (OSC 8, of any
      scheme) calls `onLinkOpen(target, event)` on a press of the main button; the app decides what it opens.
      `onLinkHover(target | null)` is where the app shows what the link really opens. `linkFinder(line)` replaces
      what is a link (a local file, an issue number): it gives `{ start, end, target }` for each, in characters.
    - `onBufferChange(buffer)` comes when output was parsed, the view scrolled or the terminal was resized, for what
      follows the lines. `OverviewStrip` is a scroll bar by another face: `count` and `extent(index)` (the bar of a
      line, `[start, end]` in cells, or null for a blank one; `textExtent(text)` makes one from text) say the lines,
      `viewport={{ start, size }}` the frame, `marks` the lines to see at a glance (`{ line, tone }`, the status tones or
      the accent), `archive={{ count, extent }}` older lines kept elsewhere (dimmer, at most 30% of the strip, and a
      press on it is `onArchiveSeek(line)`), `columns` how many cells fill the width (80), `revision` changes when
      the text did. `onSeek(line)` is the first line in sight that a press, a drag (the frame is held where it was
      taken, with no jump), the wheel (three lines) or a key asks for. It is a `scrollbar` for screen readers and the
      keyboard (Up, Down, Page Up, Page Down, Home, End) with its position said in words (`words.terminal`). It
      paints at most every 200ms. `overviewGeometry`, `lineAt`, `holdAt` and `archivedLineAt` are its pure geometry.
  - `./code`: `CodeView`, on CodeMirror 6, read-only or editable. `value` in, `onChange(value)` out at every change the
    person makes; a `value` that is not the one last given back (another file, a visual edit) replaces the text and is
    not a step of the undo. `fileName` (or a path) picks the language, `language` says it when the name does not; the
    language is loaded when it is first shown, each its own chunk (CSS, HTML, JavaScript, JSX, TypeScript, TSX, JSON,
    Markdown, Python, Rust; `codeLanguageOf` gives a name's language and its label for a status line, `loadCodeLanguage`
    its CodeMirror support); a name with no language is plain text, and `extensions` carries the app's own (YAML, a key
    map) into the editor. `docId` (the file name by default) keeps a state for each text while the view lives: going back
    to a file brings back its undo steps and its selection, unless its text changed while it was away; `ref.forget(id)`
    lets one go. `readOnly` can be selected and searched (Ctrl F) and says it is read-only to screen readers;
    `lineNumbers` (with the fold arrows, on by default), `wrap` (prose wraps and code scrolls by default), `tabSize`,
    `tabIndents` (Tab moves the focus on, as on every page, unless it is set), `phrases` (the words of CodeMirror's search
    panel, by its phrases), `autoFocus`, and a `ref` with `focus`, `forget` and `view` (CodeMirror's own). The theme is
    made from the tokens as they resolve where the view is (`codeColors`, `codeTheme`): the ground, the ink, the muted ink
    for the gutter, the lines, the selection (`selected`), the accent for the caret, and the theme's colours of code for
    the syntax (its own `syntax` where it sets them, else info for keywords, success for strings, warning for numbers
    and meta, the accent for functions and tags, the muted ink for comments and punctuation; destructive for what is
    wrong); it is made again when the page's look changes (the scheme
    included: CodeMirror is told whether it is dark). The font and the size are the page's, written as variables, so a
    font or a density change moves the code. The focus ring is inside the edge.
    Use `CodeBox` for a snippet. Set `language="diff"` for a single patch.
    For a set of changed files use [FileChangesReview](#review-file-changes).
  - `./markdown`: `MarkdownDocument`, a Markdown document that is read, searched and edited in one place. `value` in,
    `onChange(value)` out; with no `onChange` it is only read and has no views to choose. Three views (`mode`,
    `defaultMode`, `onModeChange`): `read` draws the text as `MarkdownBlocks variant="article"` on a `ReadingLayout`,
    with an `OnThisPage` of its sections where it has at least two (`outline`, on by default). `size` sets both panes
    to `md` (16px) or `lg` (18px). Choose a `FontId` for the body with `font` and for the source with `sourceFont`.
    `edit` is the source in a `CodeView` under a bar of marks (bold Ctrl B, italic Ctrl I, code, link Ctrl K,
    bulleted, numbered and check lists, quote) that write Markdown around the selection or before its lines and take
    it away when it is already there; `split` is both side by side, offered from 720px of its own width (narrower, it
    is the editor). One search in the bar serves every view: it finds the text as it is read in `read` (a match may
    run through a bold word or a link, never from one block to the next) and the source wherever the editor is shown;
    the matches are painted in the colours of every search, counted and read out («2 of 6»), and stepped through with
    Enter, Shift+Enter or the two arrows, going round at the ends. Ctrl F inside the document goes to the field
    (`ref.focusSearch()` for the app's own key), Esc empties and closes it. The matches of the drawn text are painted
    with the CSS Custom Highlight API over the text's own nodes; a webview without it still counts and reaches them.
    `onLink(href)` follows a link as on `MarkdownBlocks`, and a link to a heading of the document («#install») goes
    there by itself. `tools` adds `ToolbarButton`s after the views (save, export); `docId` keeps the editor's undo
    steps for each document; `fill` makes it as tall as its region, the bar fixed and the text scrolling under it
    (absent, it is as tall as its text and the bar stays in sight while the page scrolls). `plugins` draw fenced
    blocks of their language in the drawn text, and `resolveImage` says where an image the app keeps is drawn from,
    as on `MarkdownBlocks`. `onUploadImage(file)` (the same as `RichTextEditor`'s) takes the images the person puts in
    the text, pasted in the editor, dropped on it or chosen with the Image tool it adds to the bar, and returns the
    address to write (or a promise of it): «![name](address)» goes where the image was put, carried through what was
    typed meanwhile; a promise rejected writes nothing, and the app says why.
  - `./mermaid`: `MermaidDiagram` draws a diagram written in Mermaid's language (`code`; `aria-label` names the
    drawing, `fallback` is shown under a line that says so when the text is no diagram), and `mermaidPlugin` draws the
    «```mermaid» fences of a Markdown text with it. Mermaid is an optional peer dependency the app installs
    (`npm install mermaid`); it is loaded when the first diagram is drawn. Its `base` theme is given the page's tokens
    where the diagram is (the ground, the ink, the lines, the quiet fills, the page's font) and the diagram is drawn
    again when the look changes. It runs in Mermaid's `strict` security level: the text of a diagram is never run as
    HTML or script and a click in a diagram does nothing. A text that changes rests 200ms before it is drawn again;
    the drawing is an image for screen readers, scrolls sideways when wider than its place, and is left out of a
    `MarkdownDocument`'s search (which finds the source).

  ```tsx
  import { MarkdownBlocks, type MarkdownPlugin } from '@acaprino/sigrid/components'
  import { mermaidPlugin } from '@acaprino/sigrid/mermaid'

  // A constant outside the component: the same list at every render.
  const PLUGINS: readonly MarkdownPlugin[] = [mermaidPlugin]

  <MarkdownBlocks variant="article" text={source} plugins={PLUGINS} />
  ```

  - `./geo-map`: `GeoMap`, a geographic map the app controls, for choosing a place and a distance around it or
    previewing an area. MapLibre GL JS is an optional peer dependency the app installs at the pinned version
    (`npm install maplibre-gl@6.23.0`); it is loaded when the first map is drawn, and only on a device with WebGL 2.
    The app's bundler gives its worker an address of the app's own origin (Vite's `?worker&url`), so the map needs no
    worker made from a Blob and no `eval`: a policy with `worker-src 'self'` (or `script-src 'self'`) holds; its
    stylesheet is put in the page by the part, which needs `style-src 'unsafe-inline'` as the terminal does.
    - Controlled: `center` and `zoom` (the view moves when they change), `point` (the pin) and `radius` (metres),
      `markers` (`{ id, point, label, emphasis }`), and the ground the app supplies for the area in view: `lines`
      (streets and paths, `rank` `major`, `minor` or `path`) and `labels` (names at points). Points are
      `{ lat, lon }` in degrees. Nothing is fetched by the part: no tiles, glyphs or sprites.
    - Callbacks report what the person asks for and change nothing by themselves: `onPointChange(point)` (a click,
      the pin dragged, the arrow keys, «Pin at the centre»), `onRadiusChange(metres)` (the slider between
      `radiusMin` and `radiusMax`, 100 to 10,000 by 50 by default) and `onViewportChange(bounds, zoom, center)` after
      every move of the view, the person's or the app's (use it to load the streets of the area). An app that keeps
      the view gives `center` and `zoom` back as they came, so a later change of its own (a «Back to my place») moves
      the view; one that does not keep them leaves the person's view where it is. A pan never moves the pin, chooses
      a mark or puts the view back; a press on the map gives it the focus, as on any control. `readOnly` keeps the pin where it is.
    - The radius is drawn on the ground: a ring of points that many metres from the pin on the sphere of the mean
      Earth radius (`geoCircle`), so 100 m stays 100 m at every latitude and zoom. `geoDistance`, `geoDestination`,
      `geoOffset` and `metresPerPixel` come from the same entry, for the distances an app shows beside the map.
    - Keys: the map is one tab stop; where the pin can move, the arrows move it (Shift for a longer step), Enter or
      Space puts it at the centre; otherwise the arrows move the view. Plus and minus zoom. The coordinates are
      written as text under the map and said when they change, the marks are listed by name, and the credits
      (`credits`, `{ label, href }`, an `http(s)` address only) are written under it. Without WebGL the map's place
      shows a note, and the keys, the coordinates, the radius, the list and the credits keep working.
    - The colours are the page's tokens, read again when the look changes; names are drawn as text with the page's
      font, never as markup. A view the app moves glides with the `graph` movement; with that movement off (its
      switch or the Minimal preset), motion off or reduced it jumps, names do not fade in and a pan has no inertia.
      MapLibre keeps that choice for the whole page: the map made last decides the inertia of every map on it.
    - A drag of the pin ends wherever it is let go, on the map or not, and asks for the last place it had on the
      map; a touch the system cancels asks for nothing. The pin is then drawn from `point` again, so a point the
      app refuses goes back.

  ```tsx
  import { GeoMap, type GeoPoint } from '@acaprino/sigrid/geo-map'

  const OSM = [{ label: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' }]

  <GeoMap
    center={view.center} zoom={view.zoom} point={pin} radius={radius} lines={streets} labels={names}
    credits={OSM} label="Where to remind you"
    onPointChange={setPin} onRadiusChange={setRadius}
    onViewportChange={(bounds, zoom, center) => {
      setView({ center, zoom })
      loadStreets(bounds, zoom)
    }}
  />
  ```

  - <a id="generative-entry"></a>`./generative` exports `GenerativeSurface`, `generativePlugin`,
    `createGenerativeCharts` and `createGenerativeDiagrams` for `sigrid-ui` fences in
    [`Chat`](#a-conversation-with-an-assistant), `MarkdownBlocks` and `MarkdownDocument`. Use
    `SIGRID_GENERATIVE.prompt()` for a standalone program and `SIGRID_GENERATIVE.prompt({ mode: 'fenced' })` for
    Markdown. The preset has **39 core parts**:
    - Layout and surfaces (9): `Column`, `Cluster`, `Split`, `Grid`, `Section`, `Separator`, `Card`, `Disclosure` and
      `Tabs`.
    - Content and data (16): `Text`, `Badge`, `Popover`, `Note`, `Metric`, `DescriptionList`, `ItemList`, `Steps`,
      `Table`, `ComparisonList`, `ChangeSummary`, `Progress`, `Sparkbars`, `BarList`, `CategoryBar` and `Tracker`.
      See [feedback in generated interfaces](ai-documents.md#feedback-in-generated-interfaces).
    - Forms (10): `Form`, `TextField`, `ChoiceField` (single choice compacting >5 into `Select`, or `multiple=true` +
      `defaultValues` folding >5 behind `Disclosure`), `SwitchField`, `CheckboxField`, `NumberField`, `SliderField`,
      `DateField`, `DateRangeField` and `Checklist`.
    - Actions (4): `Button`, `Suggestions`, `MatchReview` and `ArtifactCard`.
    - `createGenerativeCharts` accepts any subset of **7 charts** (`BarChart`, `LineChart`, `ComboChart`, `PieChart`,
      `RadialGauge`, `Treemap`, `Heatmap`) from `/chart`, and `createGenerativeDiagrams({ Diagram })` accepts
      `Diagram` from `/graph` (all 21 diagram types). Only adapters passed to `extendGenerativeLibrary` are available
      to the model, keeping `/generative` free of chart and graph runtime dependencies by default.
    - `ActionReceipt` stays host-only and is never registered in `SIGRID_GENERATIVE`.
    - `actions` restricts allowed intents and defines app-owned validation and confirmation. `onAction`
      receives the intent, values, part, node ID and any confirmation. Authorize the operation in the host.
      See [streaming and action handling](ai-documents.md#stream-interactive-interfaces-acaprinosigridgenerative).
  - `./generative/core` exports the parser, resolver, schema (`g`, including `g.nullable(schema)` for nullable scalar
    or array slots) and prompt builders for use without React.
    Pass `{ streaming: true }` while reading partial calls. Resolve the final program again with streaming off.

  ```tsx
  import { DataTable, type DataColumn } from '@acaprino/sigrid/table'
  import { VirtualList } from '@acaprino/sigrid/virtual'
  import { ReorderList } from '@acaprino/sigrid/reorder'
  import { RichTextField, EmailComposer, EMPTY_EMAIL } from '@acaprino/sigrid/rich-text'

  const columns: DataColumn<File>[] = [
    { id: 'name', header: 'Name', cell: (file) => file.name, sortValue: (file) => file.name },
    { id: 'size', header: 'Size', cell: (file) => size(file.kb), sortValue: (file) => file.kb, align: 'end' },
  ]
  <DataTable aria-label="Files" columns={columns} rows={files} rowId={(file) => file.id} virtual className="h-96" />

  <VirtualList aria-label="Messages" count={mail.length} fill>
    {(index) => <ItemRow title={mail[index].from} description={mail[index].subject} />}
  </VirtualList>

  <ReorderList aria-label="Columns" items={lanes} itemId={(lane) => lane.id} itemName={(lane) => lane.name} onReorder={setLanes}>
    {(lane) => lane.name}
  </ReorderList>

  import { Board, BoardCard } from '@acaprino/sigrid/assemblies'
  <Board aria-label="Project board" columns={columnsWithTasks} getKey={(task) => task.id}
    onItemReorder={(id, columnId, beforeKey) => moveTask(id, columnId, beforeKey)}
    renderItem={(task, { moveAction }) => (
      <BoardCard title={task.title} actions={moveAction?.(task.title)} />
    )}
  />

  <FormField label="Notes"><RichTextField value={html} onChange={setHtml} /></FormField>

  // In the app's CSS, after theme.css: @import "@acaprino/sigrid/graph.css";
  import { GraphCanvas, GraphLegend } from '@acaprino/sigrid/graph'
  <GraphCanvas aria-label="Plan" nodes={[{ id: 'a', label: 'Launch' }, { id: 'b', label: 'Design', detail: '2 of 4 done' }]} edges={[{ from: 'a', to: 'b' }]}
    selected={chosen} onSelect={setChosen} search minimap fill />
  // A part the app goes into names the action: { id: 'orders', label: 'Orders', openLabel: 'Open Orders' }.
  <GraphCanvas aria-label="Calls" model="graph" nodes={parts} edges={calls} selected={chosen} onSelect={setChosen}
    onOpen={(id) => setScope(id)} fill />
  // A line the person chooses (a message, a call): every edge has an `id`, and the app keeps the two choices.
  <GraphCanvas aria-label="Messages" model="graph" nodes={agents} edges={messages} selected={agent} onSelect={setAgent}
    selectedEdge={message} onSelectEdge={setMessage} fill />
  // Under a row of filters and over its key, it takes the height they leave.
  <Column fill pad="md">
    <Cluster>{filters}</Cluster>
    <GraphCanvas aria-label="Calls" model="graph" nodes={parts} edges={calls} fill />
    <GraphLegend aria-label="Kinds of line" entries={kinds} />
  </Column>

  // A path of two steps, a line that waits and one that never goes together; the view moved by the app.
  const view = useRef<GraphCanvasHandle>(null)
  <GraphCanvas ref={view} aria-label="Plan" nodes={nodes} fill
    edges={[...tree, { from: 'copy', to: 'pages', kind: 'link', style: 'dashed', tone: 'warning', label: 'needs the text' },
      { from: 'review', to: 'host', kind: 'link', style: 'dotted', tone: 'destructive', directed: false, label: 'not the same week' }]}
    steps={path} />  // const path = useMemo(() => new Map([['copy', [1]], ['pages', [2]]]), []): one Map while the path is the same
  // Its key, under it: each kind of line, its word and how many there are.
  <GraphLegend aria-label="Kinds of line" entries={[{ label: 'Hangs from', count: tree.length },
    { label: 'Needs the text', style: 'dashed', tone: 'warning', count: 1 }, { label: 'Not the same week', style: 'dotted', tone: 'destructive', count: 1 }]} />
  // A summary beside it, if the app wants one, is its own words: <Text variant="caption">8 of 12 lines in sight</Text>.
  <Button variant="outline" onClick={() => view.current?.focus(['copy', 'pages'])}>Show the path</Button>
  // Laid out by the app (ELK in a worker answers each box and each route): its places, sizes and routes, and its key.
  <GraphCanvas aria-label="Map" model="graph" layoutKey={layout.key}
    nodes={parts.map((part) => ({ ...part, ...layout.nodes[part.id] }))}
    edges={calls.map((call) => ({ ...call, points: layout.edges[call.id] }))} fill />
  // One of the app's things drawn in several places, another's service, a group not opened, words on a choice, and
  // two lines between the same two parts (each with its own id, drawn side by side).
  <GraphCanvas aria-label="Map" model="graph" selected={entity ? drawnAs(entity) : null} onSelect={choose}
    nodes={parts.map((part) => ({ id: part.id, label: part.name, external: part.outside, hiddenCount: part.closed ? part.count : undefined }))}
    edges={calls.map((call) => ({ id: call.id, from: call.from, to: call.to, label: call.kind, labelShown: call.flow ? 'always' : 'chosen' }))} fill />
  // A group opened in place: the app keeps which are open and lays them out nested; what an open group holds is
  // placed from its corner. The things move, the layout can be put back, and the changes glide.
  <GraphCanvas aria-label="Map" model="graph" layoutKey={layout.key} minFitZoom={0} movable animated fill
    onToggle={(id) => setOpen((now) => (now.includes(id) ? now.filter((it) => it !== id) : [...now, id]))}
    nodes={parts.map((part) => ({ id: part.id, label: part.name, icon: part.icon, image: part.logo, ...layout.nodes[part.id],
      ...(part.holds ? { open: open.includes(part.id), hiddenCount: open.includes(part.id) ? undefined : part.holds } : {}),
      group: part.parent && open.includes(part.parent) ? part.parent : undefined }))}
    edges={calls.map((call) => ({ id: call.id, from: call.from, to: call.to, points: layout.edges[call.id], path: flow.has(call.id) }))} />
  // A diagram read at a glance: the things wear the colour of their kind, a dashed boundary is an area inside a
  // group, the lines have colours of the palette and the request that runs is a flow. The key says each colour in
  // words, and the chosen thing has a card beside it (`details`). In the tree mode a double press opens and closes a thing.
  <GraphCanvas aria-label="Architecture" model="graph" colored selected={chosen} onSelect={setChosen} fill
    nodes={[{ id: 'runtime', label: 'Runtime', icon: 'package', color: '#f5a623', open: true },
      { id: 'zone', label: 'Policy boundary', icon: 'lock', color: '#e34432', frame: 'dashed', open: true, group: 'runtime' },
      { id: 'policy', label: 'Policy', icon: 'lock', color: '#e34432', group: 'zone' },
      { id: 'router', label: 'Router', icon: 'code', color: '#2f9e6e', group: 'runtime' }]}
    edges={[{ id: 'request', from: 'router', to: 'policy', color: '#2f9e6e', flow: running }]}
    details={(id) => <><PopoverTitle>{nameOf(id)}</PopoverTitle><Text variant="note">{aboutOf(id)}</Text></>} />
  <GraphLegend aria-label="Key" entries={[{ thing: true, icon: 'package', color: '#f5a623', label: 'Area' },
    { thing: true, icon: 'code', color: '#2f9e6e', label: 'Logic' },
    { thing: true, icon: 'lock', color: '#e34432', label: 'Policy' },
    { color: '#2f9e6e', flow: running, label: running ? 'Request running' : 'Request' }]} />
  // The terminal and the code view (no CSS to import: the terminal brings xterm's)
  import { Terminal, OverviewStrip, textExtent, type TerminalHandle, type TerminalBufferView } from '@acaprino/sigrid/terminal'
  import { CodeView } from '@acaprino/sigrid/code'
  const shell = useRef<TerminalHandle>(null)
  const [lines, setLines] = useState<TerminalBufferView | null>(null)
  <div className="flex h-96">
    <Terminal ref={shell} aria-label="Shell" className="min-w-0 flex-1"
      onData={(data) => session.write(data)} onResize={(cols, rows) => session.resize(cols, rows)}
      onLinkOpen={(target) => openInBrowser(target)} appKeys={(event) => event.ctrlKey && event.shiftKey && event.key === 'T'}
      onBufferChange={setLines} />
    {lines ? <OverviewStrip count={lines.length} extent={(i) => textExtent(lines.line(i))}
      viewport={{ start: lines.viewportY, size: lines.rows }} onSeek={(line) => shell.current?.scrollToLine(line)} /> : null}
  </div>
  // session.onOutput((bytes) => shell.current?.write(bytes))
  <CodeView value={text} onChange={setText} fileName="src/main.rs" aria-label="Source" className="h-full" />
  <CodeView value={text} fileName={file.path} readOnly />
  ```

  Measured on the showcase's production build: ten thousand rows scroll with about 1.3 ms of script a frame and
  sort by a text column in about 30 ms; a key in the rich text costs about 1.3 ms (the buttons are drawn again only
  when one of them changes); nothing runs while nothing happens. With the processor four times slower the scroll
  stays under 7 ms a frame.
- Words: a component's content is the app's. The few words a component says by itself (the name of a close
  button, «Page 2 of 5», the announcement of a label added) come in every language Sigrid speaks: English
  (`DEFAULT_WORDS`) and Italian (`ITALIAN_WORDS`), by language in `WORDS_BY_LANGUAGE`, with the locale of each in
  `LOCALE_BY_LANGUAGE`. An app chooses its language once, at its root: `<WordsProvider
  words={WORDS_BY_LANGUAGE[language]} locale={LOCALE_BY_LANGUAGE[language]}>`, and `document.documentElement.lang =
  language`, so screen readers and the browser read the page in it. It translates nothing of the toolkit: an app that
  kept a whole pack of its own (an object typed `Words`, which no longer compiles once `Words` gains a group) deletes
  it and takes `WORDS_BY_LANGUAGE`, or passes the few words it says otherwise as a partial pack. The locale
  writes the dates and numbers of date fields, `Schedule`, `Heatmap` and default statistical chart numbers, and
  gives them the first day of the week (a part's `weekStart`, a `WeekDay` of the main entry, names another); a
  component's `locale` or formatter takes precedence. `MotionChoice` and
  `SoundSettings` read their words from the provider too; the other choices of the look take theirs as `text`, ready
  by language in `/assemblies` (`LOOK_TEXT_BY_LANGUAGE`; `SOUND_SETTINGS_TEXT_BY_LANGUAGE` and
  `MOTION_CHOICE_TEXT_BY_LANGUAGE` for an app that passes those two itself). A language the suite needs and Sigrid
  does not speak yet is added to Sigrid, whole (every key of `Words` and every text pack), for every app: no app
  translates the toolkit on its own (the owner's decision of 2026-12-06). A word that takes a value is a function
  (`page: (page, total) => …`), so each language orders and inflects it as it needs. A component's own prop
  (`placeholder`, `clearLabel`, the `text` of `MotionChoice` and `SoundSettings`) still wins; the helpers outside a
  component (`kindLabel`, `stateText`, `overLimitNotice`, `withinLimit`) take the words
  as their last argument, and `useWords()` gives them to an app's own component.
- `DREAMDIVER_ICONS` (Dreamdiver) is the built-in default original icon pack for all Sigrid apps. An app may switch its
  whole interface to another official pack and configure live rendering parameters at its root with
  `<IconProvider pack={…} strokeWidth={…} cap={…} join={…} secondaryOpacity={…} secondaryTone={…}>` (`IconProvider`,
  `DREAMDIVER_ICONS`, `useIconPack`, `useIconSettings` and `applyIconSettings` from `@acaprino/sigrid`, or `iconSettings`
  on `extendTheme` / `applyThemePreset`). The 14 optional packs are
  Lucide, Tabler, Phosphor, Hugeicons, Remix Icon, Carbon, coolicons, Keyline, TDesign, Siemens iX, Iconaut, Fluent UI, MingCute, and Omakase.
  The [icon guide](icons/README.md) lists the available styles and corners with their imports, and the sizes each family drew its icons for.
  When a filled variant is absent, the regular drawing from the selected family stays in place.
  `DREAMDIVER_ICONS` is also re-exported from `@acaprino/sigrid/icons-dreamdiver`.
  Both `<Icon name="…" />` and every built-in control's chrome (chevrons, checks, sort arrows, drag grips, item kinds)
  follow the active pack and settings, sharing coarse-pointer sizing (and the theme's non-scaling stroke on stroke packs;
  `Dreamdiver` preserves crisp `butt` terminals with calm `round` joins via `data-glyph-cap="butt"` and renders
  unbloated solid focal dots without stroke bleed, sharp outlines in coolicons, Keyline and TDesign use `data-glyph-sharp=""`,
  and Omakase sharp outlines use `data-glyph-sharp="square"`). **No cross-pack fallback (axiom):** every official
  pack is self-contained and maps all 261 semantic meanings and 18 chrome glyphs natively from its own set — when an
  upstream set lacks an exact match, it selects the semantically or graphically closest icon from that same set, never
  falling back to `DREAMDIVER_ICONS` or another pack. Packs are chosen once by the app at its root, not by the user.
  All 261 semantic names are grouped into 11 theme areas (`ICON_CATEGORIES`, `ICON_CATEGORY_META`, `ICON_CATEGORY_OF`,
  `iconsInCategory` from `@acaprino/sigrid/primitives`), searchable in English and Italian with
  `npm exec --no -- sigrid-catalog --search-icons "prova di pagamento"`, `--category finance`, `--categories` and `--packs`,
  and browsable across all 15 packs with live style, corner, drawing, stroke, terminal/join and secondary-layer controls in the showcase's Icons page (`?view=icons`). Full per-pack technical specification
  sheets (visual DNA, distinctive signatures, grid/stroke/cutout rules and extension guidelines) live in
  [docs/icons/README.md](icons/README.md). See [icon credits](../THIRD_PARTY.md#icons).
  In app interfaces, give `Icon` a registered meaning such as `<Icon name="archive" />`. `ICON_NAMES` covers the views
  and settings, the menu entries, the actions of a mail, calendar or editing screen (`mail`, `reply`, `archive`,
  `bold`, `undo`, `attach`, `windowMinimize`…), the rows of a tree of files (`folder`, `folderOpen`, `file`), the parts
  of a project and of a system (`code`, `branch`, `package`, `layers`, `graph`, `gateway`, `device`, `key`, `globe`,
  with `external` for what leaves the app), the parts of a workspace (`terminal` for a shell, `split` for a pane divided
  in two and the action that divides one, `sliders` for the settings of one thing, as `settings` is the app's) and the four tones of a message (`info`, `check`, `alert`, and `error`,
  the circle with an X of every failure). `globe` says what a thing is (the web, a site, a browser); `external` says
  what a press does (it opens a page outside the app), so it goes on a button, a row or a menu entry, not on a thing
  for being outside: on a `GraphCanvas` that is the word «external» (`GraphNode.external`), beside whatever icon the
  thing has. An icon a function needs that is not among them is added to Sigrid's names, never by the app. A name Sigrid does not draw
  (one read from data: check it with `isIconName`) is an empty slot of the same size. An app's own icon, its mark, is
  not part of this: it stays the app's.
- Upgrading from 4.x: the icon packs are gone from the source, and leave the package with 5.0.0, the next major release. `ICON_PACKS`, `IconPack`, `DEFAULT_ICON_PACK`, `isIconPack`,
  `IconPackChoice` and `IconPackText` are gone: drop the choice of a pack from the app's settings and stop saving it (a
  pack saved before is ignored). `IconPackProvider`, `useIconPack`, `IconSet`, `IconDrawing`, `IconArt` and `Icon`'s
  `pack` prop are gone: remove the provider around the app (`Icon` draws the set without it), and ask for a meaning of
  the app's own to be added to Sigrid's names (until then it is an empty slot). `Icon` no longer writes
  `data-icon-pack`. No name is kept as an alias.
- Status colours, beside the red: `success` and `warning` (text, each with a `-soft` fill) and `highlight` (behind a
  match inside a text). Fixed for every theme, as the red is; the engine keeps their contrast on every theme.
- `./theme.css` and `./fonts.css`: to `@import` in an app's own Tailwind CSS (with an `@source` on this package's
  `src`, and `@source not` on `src/internal/motion-impl.tsx`).
- `./styles.css`: the compiled CSS, for a page that does not compile Tailwind itself.
- DOM hooks an app can rely on: the stack of notices carries `data-toasts` (`TOASTS_ATTR`), which keeps it pressable
  above a modal `Dialog` or `Sheet` (a stack an app draws itself takes the same mark and is a live region, `role="status"`
  or `aria-live`, so the modal layer does not hide it from assistive technology), and writes the room it takes
  at the bottom of the window to `--toasts-room` on the root (`TOASTS_ROOM_VAR`, only while notices show; sheets keep
  their foot above it with `SHEET_TOASTS_ROOM`, and a centred `Dialog` and the foot of a `Panel` keep their buttons
  above it by themselves); `AppShell` writes what it keeps at its foot (its actions, footer and `bottomBar`) to
  `--bottom-bar-room` on the root (`BOTTOM_BAR_ROOM_VAR`), an app with a bar of its own sets it, and the notices sit
  above it.
- Heights (`docs/mobile.md`, «Heights and orientation»): `useAppHeight()` keeps `--app-height` on the root as the
  height of what the person sees (`visualViewport`: the browser's bars, the keyboard, a rotation; `APP_HEIGHT_VAR`);
  `AppShell` runs it by itself and is that tall, and where it is the whole screen it keeps clear of the device's edges.
  The tokens: `--app-height` (`100dvh` until measured), `--fit-height` (it less the bottom bar's room),
  `--safe-area-max-inset-bottom` (the foot's room at its maximum, never the live inset) and
  `--safe-area-inset-top|left|right`; the variant `short:` and the query `SHORT` for a window under 500px tall.
  `Page fit` is a page of exactly one screen whose body gives way; `Column fill` is a pile as tall as its region, where
  a part that fills (`GraphCanvas`, `VirtualList`, `Empty`) takes what the others leave. A tool a view lacks keeps its
  place with `absent` (`ToolbarButton`, `ToolbarSearch`), and the words of a segment, a tab or a view are as wide chosen
  as not.

## Design rules, showcase and checks

When a view or state changes, keep the content people use to orient themselves recognizable. Pocket Ledger keeps
the payee, amount and reference together from bill review to receipt. Ridge keeps the week in view while the person
explores different days. See [layout patterns](patterns.md#keep-a-reference-across-views).

- [DESIGN.md](../DESIGN.md) specifies R1–R15 and the base tokens. The base uses soft 4/6/10px corners and
  Balanced tone. Presets can set different measures, typography and tone. Follow the [screen rules](screen-rules.md)
  when choosing controls and arranging surfaces.
- `docs/patterns.md`: how to put the parts together into a whole screen (the frame and its regions, the title bar,
  which form of navigation, five screens to start from, narrow windows). Recommendations, not rules: the showcase
  shows each one live under «Layout patterns», in the Layouts chapter, beside the seven structures of its example apps
  (Explorer, Workstation, Report console, Monitor, Dashboard, Panels, Feed) with neutral content.
- `docs/mobile.md`: the system on a phone. The idea (the same app in one column, one job on each screen, act at the
  foot, undo and do not ask), what the toolkit does by itself (44px with a finger, 16px text and fields, the drawer, the date
  card as a sheet…) with the measures at 390px, what an app adds (which navigation, the bar, actions, forms, sheets),
  seven layouts and their code. The showcase shows it under «On a phone» in each guide view, and as one small app in a
  frame as wide as a phone under «Phone layouts», in the Layouts chapter.
- `docs/component-inventory.md` and `docs/tokens.css`: the historical 2026-11-20 component audit, and the tokens with
  the file each one comes from.
- `docs/mui-reference.md`: Sigrid against MUI Core and MUI X (tokens, rendering, components, Data Grid, pickers,
  charts, tree), with the gaps ranked and what is left out on purpose. A reference for the owner, nothing adopted.
- Run `npm run showcase` in the checkout to explore the system and its interactive examples. The showcase
  keeps its own frame neutral while previews apply their selected theme, palette and layout.
  Open `?view=foundations#themes-colors` for the colour generator, `?view=agents` for setup and plugin
  instructions, or `?view=agents#agents-checks` for the verification commands. The showcase is a development
  tool in the repository.
- [Sigrid Canvas](design-canvas.md) at `/canvas.html` compares the screens of the React examples, the test and theme
  apps and the UX flows. Duplicate a frame to compare two widths, themes or schemes, inspect an element, pin a comment on it, import
  Antidraw positions and sizes, or download a frame selection for review. An agent that made and checked a requested
  change can resolve its comment, or dismiss one you agreed needs no change, and Canvas reads the reply back. Each
  preview runs the example in its own viewport. A pinned comment carries markup and field values into the file: see
  [what the file reveals](design-canvas.md#what-the-file-reveals).
- `npm run design:check` checks the toolkit sources against the design rules using `design-check.config.json`
  and `design-check.known.json`. The CI job also runs the type checks, Vitest and Playwright.

## For coding agents

Start with [AGENTS.md](../AGENTS.md) in the installed package. The [index](../llms.txt) links the examples
by task, with source in `showcase/written/`.
In the toolkit checkout, `npm run agents` writes `agents/catalog.json` and `agents/examples/`.
`npm run agents:check` verifies both against their sources. The starter is maintained separately.

[Start a project](../README.md#quick-start) with the release or a packed checkout. Use the
[agent guide](../AGENTS.md#read-before-you-write) for catalogue queries and the [verification guide](checks.md)
for commands, report fields and [release differences](checks.md#release-differences).

### Optional plugin

The [installation guide](https://github.com/acaprino/sigrid/tree/main/plugins/sigrid) covers Claude Code,
Antigravity, Codex, OpenCode, Pi, DeepSeek Harness and Hermes Agent. Use `sigrid-new-app` for scaffolding,
`sigrid` for screens, `sigrid-canvas` for [Antidraw layouts and agent handoffs](design-canvas.md),
`sigrid-diagrams` for [repository diagrams with source references](diagrams.md#trace-a-repository),
`sigrid-theme` for appearance, `sigrid-native` for a Tauri window or phone,
`sigrid-review` for a design review and `sigrid-audit` for a report of measured findings and remaining manual checks. The showcase's **For agents** page has
copyable prompts and host-specific commands. The generated apps also work with agents that read project
instructions directly.

## Use a release

Every merge of `develop` into `main` publishes a [GitHub Release](https://github.com/acaprino/sigrid/releases) (tag
`v<version>`). The repository is public: no login is needed to download. Each release holds four files:

- `acaprino-sigrid-<version>.tgz`: the package, with what `files` in `package.json` lists: `dist/`, `src/` (Tailwind's
  `@source` and the `./theme.css`, `./fonts.css` and `./src/*` exports need it), `tauri/`, `bin/` (`sigrid-new`, `sigrid-catalog`, `sigrid-check`, `sigrid-audit`, `sigrid-look`, `sigrid-colors`),
  `agents/`, `docs/`, `tools/zero-slop-design/`, `AGENTS.md`, `DESIGN.md`, `llms.txt`, `LICENSE`, `THIRD_PARTY.md`,
  `README.md` and `provenance.json`, with `package.json` itself.
- `sigrid-plugin-<version>.zip`: the self-contained agent plugin bundle (`plugins/sigrid/`), with its
  host adapters, eight skills and manifests aligned to `<version>`.
- `manifest.json`: `{ "version", "packages": [{ "name", "file", "sha256" }], "plugin": { "name", "file", "sha256" } }`,
  the SHA-256 of the package and of the plugin bundle.
- `SHA256SUMS`: `<sha256>  <file>` for every other file of the release.

```bash
# Use a single version for the package, plugin and checksums.
version="${SIGRID_VERSION:?Set SIGRID_VERSION to the release number without the v prefix}"
base="https://github.com/acaprino/sigrid/releases/download/v$version"
(
  for file in "acaprino-sigrid-$version.tgz" "sigrid-plugin-$version.zip" manifest.json SHA256SUMS
  do
    curl -fLO "$base/$file" || exit 1
  done
  sha256sum -c SHA256SUMS && npm install "./acaprino-sigrid-$version.tgz"
)
```

With the GitHub CLI, `gh release download "v$version" --repo acaprino/sigrid` downloads all four files.

`sha256sum -c` should report `OK` for the package, plugin archive and `manifest.json`. Inside the package,
`provenance.json` records the package name, version, source commit and SHA-256 of every package file
except itself. The build reads `git rev-parse HEAD` before the workflow commits the version bump.
The tag points to that later version commit. A published version and its tag are immutable.

The release is built by `npm run release` (`scripts/release.mjs`: build, the checks CI runs, tests, then pack). To try it
locally, `npm run release -- --skip-test` fills `release/` (not committed) without the tests.

## Build and test

```bash
npm ci
npm run agents:check         # generated catalogue and example apps
npm run design:check         # the sources against DESIGN.md
npm run typecheck            # tsc --noEmit, the sources and tauri/
npm run showcase:typecheck   # the showcase
npm run typecheck:test       # the sources and the tests together
npm run build                # dist/index.js (+ chunks/, Motion separate), dist/index.d.ts, dist/styles.css, dist/fonts/
npm exec --no -- playwright install chromium webkit
npm test                     # Vitest and Playwright
```

Use `npm run test:unit` for focused regressions and package contracts. `npm run test:browser` starts the built
showcase and runs the interaction scenarios, including touch scenarios at 390px, in the two engines of Tauri's web
views: Chromium (WebView2, Android) and WebKit (macOS, iOS, Linux). Add `--project=chromium` or `--project=webkit`
to run one of them. CI installs each engine and its system dependencies on machines of its own. For an installed
Chrome or Edge in the Chromium project, set `SIGRID_TEST_BROWSER` to `chrome` or `msedge`.

An app's product package bundles the toolkit from this `dist` (its build and tests can rebuild it when the sources are
newer), and the app builds both before its own build.

