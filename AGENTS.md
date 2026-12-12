# Sigrid for agents

This file is for a coding agent (Claude Code and others) that builds or changes the interface of an app with
`@acaprino/sigrid`. It comes with the package: in an app it is at `node_modules/@acaprino/sigrid/AGENTS.md`, and the
paths below start from that folder. The last section is for work on the toolkit itself.

Sigrid is a React UI system in four levels, each made of the ones before it: primitives (one control each: a button,
a field, an icon, the layout parts), components (primitives put together for one need: a field with its label, a note,
a message), assemblies (components that do a whole function together: the command palette, a conversation, a table, a
graph) and applications, which are examples to start from (`agents/examples`). Under them is the ground (tokens,
themes, words) and beside them the frame of an app (`AppShell`, its two forms, the patterns) and the wiring of a Tauri
window (`@acaprino/sigrid/tauri`). ADHD first: calm neutral surfaces, one accent that says where to look and what to
press, one clear action at a time, and shared controls that never move (R14). It runs in a browser and in a Tauri
window, on a computer and on a phone.

## One base, one look inside a theme (the owner's rule)

Every app that uses Sigrid behaves the same: the same component for the same need (a file tree is the same component
in every app), the same keys and gestures, the same rules (R1 to R14). Every app sharing a complete generic theme also
looks the same: the same surfaces, shadows, spacing, type, icons, motion and preferred window frame (the title bar and
its height, where the places stand, the corners of the window, the foot). From one theme to the next the look and the
frame differ (the owner's rule of 2026-12-10): `margin` is a dense square desktop terminal with menus and workspace tabs,
`kinetic` is a roomy consumer phone look, `ashfall` is a quiet hairline workspace. A theme only chooses among the parts
and base-engine dials Sigrid already has; it never brings a part or stylesheet of its own. A form a theme needs and
Sigrid lacks is added to Sigrid, generic, and then chosen. Inside a theme, what differs from one app to the next is the
layout, which follows what the app does, its brand colour (palette) and its app mark. An app's icon is its
own mark (the picture of the app, its window and its brand); the icons of its interface are drawn through `Icon`
from Sigrid's default original set (`DREAMDIVER_ICONS`, Dreamdiver) or another official pack chosen once at the app root
with `IconProvider`: two other Sigrid originals (`NEOTOKYO_ICONS` from `@acaprino/sigrid/icons-neotokyo`, `XIOX_ICONS` from
`/icons-xiox`) and five shadcn-aligned sets (`LUCIDE_ICONS` from
`/icons-lucide`, `TABLER_ICONS` from `/icons-tabler`, `PHOSPHOR_ICONS` from `/icons-phosphor`, `HUGEICONS` from
`/icons-hugeicons`, `REMIX_ICONS` from `/icons-remix`). The user does not choose a pack.

- An app uses only Sigrid's components. It never makes a component of its own that draws: no stylesheet, no class,
  no primitive, no copy or restyling of a part of Sigrid. Its own code composes Sigrid's components into its screens
  and wires them to its data.
- An app adapts to Sigrid, never the other way round. Sigrid changes only when a component or a primitive that a
  function needs is really missing: then it is added to Sigrid, generic, and every app takes it from there.
- The same holds for an icon. Run `npx --no sigrid-catalog --search-icons "mettere da parte i soldi"` with the
  intended meaning in English or Italian. Use a result marked `<Icon name="…" />` directly in the app. Search first
  before asking for a new icon. **No cross-pack fallback (axiom, owner's rule of 2026-12-08):** when an app chooses
  icon pack X at its root, every icon in `ICON_NAMES` and every chrome glyph MUST come from pack X itself — never
  falling back to `DREAMDIVER_ICONS` or any other pack. When a function needs a meaning outside `ICON_NAMES`, draw it
  in the three original Sigrid packs **and** map it in all five upstream packs using that pack's exact icon or, if no
  literal match exists upstream, the semantically or graphically closest icon from **that same pack**. See
  [docs/icons/README.md](docs/icons/README.md).
- Before asking for a new part, look in the catalogue for the one Sigrid already has for the need. A request is
  weighed by the function that is missing, never by how the app looked before: a former look is no reason to change
  Sigrid.
- The shell in Xiox's style (the window and its title bar, the frame, the commands, the look) is Imago's, which is built
  with Sigrid: Shinatama, Daodan, Muro, Mukade and Xiox stand on it and bring only their screens. Sigrid knows no app.
  Ethel and Qamille use Sigrid without Imago and keep its look.
- Where Sigrid or Imago has already decided something, that decision holds (the owner's rule of 2026-12-04). Other
  design systems are a reference only where there is no decision, and then for one thing: shadcn/ui is the target for
  cleanliness and polish (light edges, quiet secondary text, room around things). Touch as little as possible. Nothing
  taken from the web replaces what was made for a native app: the corners, the heights and touch targets, the type
  scale, the default font, and every movement, action and gesture stay Sigrid's.

## Read before you write

| To know | Read |
|---|---|
| Which component or function there is, the entry it is imported from, its props or its arguments and what each is for | `npx --no sigrid-catalog Name` looks one name up; the whole is `agents/catalog.json` (written from the source, one list for each entry of the package: file, what it is, components and their props, functions and hooks and how each is called, the object types they take, and `icons`, every name `Icon` draws) |
| Which icon matches a meaning or theme area | `npx --no sigrid-catalog --search-icons "scontrino"` searches registered icons and their 11 theme areas in English or Italian. Add `--category finance` to narrow by theme area, `--categories` to list all areas, `--packs` to list the 8 official icon packs, and `--json` for machine output. The showcase's Icons page previews all 8 packs by area with copy buttons. Technical spec sheets and drawing rules for every pack live in [docs/icons/README.md](docs/icons/README.md). |
| A new app, when there is none yet | `agents/starter`, the project `sigrid-new` writes («Start a new app», below) |
| The look of an app: its colours, its type, its density, its motion, its sounds | «The look of an app», below |
| A whole app in the frame, to start from | `agents/examples/tasks.tsx`, `agents/examples/mail.tsx`, `agents/examples/workspace.tsx` (the sheet frame), `agents/examples/notes.tsx` (the sheet frame with one top row and document tabs), `agents/examples/triage.tsx` (a screen that fits), `agents/examples/signup.tsx` (signing in or up, then a path of steps), `agents/examples/wallet.tsx` (one navigation on a computer and on a phone: a sidebar or a hub, and pages with the way back), `agents/examples/plate.tsx` (a first screen with one protagonist: a large figure, its supporting facts, then a plain list; and a feed of cards with pictures on the quiet ground, each opening its page), `agents/examples/trails.tsx` (walks: a feed of cards with the picture over each and chips in the head of a phone screen, a week as a strip of days, a list with small pictures), `agents/examples/records.tsx` (records: `TurntablePlayer` with the record's cover on its spinning label and the track list beside or under it, and a library with the cover before each name), `agents/examples/farther.tsx` (the screens every phone app needs: a first screen that asks for one thing over a picture, the address, one question, a permission with its reason, the home, an empty list, the profile, the plan that costs), `agents/examples/hours.tsx` (a calendar a day at a time: the week as a strip in the head of the screen over the hours of the chosen day), `agents/examples/stride.tsx` (a run's page: the route on a map, three figures, the splits as bars with the fastest in the accent and named in words; the week toward its target as a ring), `agents/examples/errands.tsx` (a list read at a glance: rows of one height with the day and the project in fixed columns, one raised group of rows for each project, a heading that stays while it scrolls, and a head whose search opens in the room of its chips so the list never moves), `agents/examples/settings.tsx` (the person's choice of motion and sound, kept between visits) |
| The rules (R1 to R14), the tokens and what each component looks like | `DESIGN.md` |
| How to lay out a screen: the frame, its regions, five screens to start from | `docs/patterns.md` |
| Defaults for loading, feedback, gestures, titles, verification codes and image previews | [Familiar interaction defaults](docs/patterns.md#familiar-interaction-defaults) |
| How a person moves around the app, and which part of navigation to choose on a computer and on a phone | `docs/patterns.md`, «Choosing how to move around» and «Seven ways to move around» |
| How to design and review a screen: twenty laws of use, and what is Sigrid's own | `docs/design-laws.md` |
| What changes on a phone, and what does not | `docs/mobile.md` |
| Setup, themes, density, words, icons, the entries of the package | [Technical reference](docs/reference.md) |
| How a component is made | `src/`, which comes with the package |

Do not guess a prop, an argument or a name: look it up (`npx --no sigrid-catalog Button applyKeptScheme ToastItem`
prints the entry each is imported from, its props or how it is called, and its comment; a word that is no name lists
the names that hold it, and `--icons` the names `Icon` draws). The catalogue is large: search it, do not read it
whole. A type that ends in `…` was cut for length and is whole in the source file named beside it. If the catalogue has no component for what you
need, say so and stop: the part is added to Sigrid, generic, and is not built in the app (the first section). Do not
copy a component of the toolkit into the app, and do not add another component library for something the toolkit has.

## Start a new app

Where there is no app yet, do not write a project by hand. One command writes it, ready to run and to be checked:

```bash
# from a project that has the toolkit
npx --no sigrid-new ../my-app --name "My app" --color '#00857a'
# from nothing: the package of a release (docs/reference.md, «Use a release») brings the command
npx --yes --package https://github.com/acaprino/sigrid/releases/download/v<version>/acaprino-sigrid-<version>.tgz sigrid-new my-app
cd my-app && npm install && npm run dev
```

It writes `agents/starter` under the name and the colour given, and runs nothing: `src/look.ts` (the look, one
file), `src/main.tsx` (puts the look on the page before the first paint), `src/App.tsx` (the frame, two places with
an address each, the commands and their palette, light and dark, motion, sound, Undo in a notice), `src/Settings.tsx`
(the person's choice of sound and motion), the two checks set up (`npm run check`, `npm run look`), and an `AGENTS.md`
with a `CLAUDE.md` that send the next agent here. The first screen is a placeholder: replace it, keep the wiring.
`--toolkit` names what the app installs the toolkit from (a folder as `file:…`, a tarball); without it, the release
the command came from. An app made in the showcase's app editor (`builder.html`: screens laid out by hand, then
«Export») is the same project around one `src/App.tsx`.

An app that exists and lacks a part of that wiring takes it from the starter's files, which are the reference for
it: `agents/starter/src/main.tsx` and `App.tsx`.

## The look of an app

What sets the look is functions of the main entry, called once in the entry file, and never a class, a style or a
stylesheet. One constant holds it (`agents/starter/src/look.ts`):

| | Set with | To know |
|---|---|---|
| Themes | `THEME_PRESETS`, `extendTheme(base, overrides)`, `defineTheme(preset)`, `themeSpec`, `themePalettes`, `themePresetTone` and `applyThemePreset(root, theme)` from `@acaprino/sigrid`; pass a `ThemePreset` straight as `theme` to `applyKeptScheme` and `useSchemeCommands` (`/assemblies`) | Five pure declarative complete generic themes built exclusively from Sigrid's base-engine dials (`elevation`, `room`, `typeScale`, `chrome`, `charts`, corners, surfaces, density, fonts, icons, sounds, motion), preferred navigation `FrameDef`, and curated palette seeds (`palettes`): `dreamdiver` (Dreamdiver: native desktop suite), `neotokyo` (Neo-Tokyo: industrial AI/DevOps HUD), `margin` (Margin: warm paper or true black square workstation), `kinetic` (Kinetic: calm consumer mobile look) and `ashfall` (Ashfall: pure white/charcoal workspace with regular menu bar and inset search). Zero CSS rules or core components branch on a theme name — every theme is natively reproducible through `colorPalette`, `applyTheme`, `applyDensity`, `applyFont`, `applyMotionFeel` and `AppShell`. Any app overrides its brand colour or frame in one `extendTheme` call, or authors its own generic theme with `defineTheme`. See [Themes](docs/reference.md#themes) |
| Palettes & colours | `colorPalette({ id, label, color, harmony, spot, sidebar, ground })` (standalone OKLCH palette builder) or `color` / `harmony` / `spot` / `sidebar` / `ground` overrides on `extendTheme`, given via `applyKeptScheme` (entry file) and `useSchemeCommands` (inside `CommandsProvider`), both from `/assemblies` | One colour of the app's own on pure neutral gray surfaces (`#fafafa`/`#111111`) by default, or overlaid on top of any complete theme without discarding its shapes, typography or frame. The OKLCH engine works out every token from the seed, in light and in dark, and holds the contrast (4.5:1 text, 3:1 non-text indicators, APCA \|Lc\| ≥ 65 on fills). Preview any candidate hex in both schemes with `npx --no sigrid-colors '#00857a'` or the showcase's **Color & Palettes** (`?view=colors-generator`) before choosing it. `tone` (`calm`, `balanced` default, `vivid`) scales vividness/lightness across accents, spot, marks, charts, terminal and `color` props via `data-tone` without changing hues. `sidebar` chooses `'tenue'` (subtle), `'piena'` (dark brand-tinted bar with a calm tinted active row) or `'scura'` (sober near-black); `ground` defaults to pure neutral grays (`'neutral'`/`null`/omitted) or accepts a `#rrggbb` surface tint. Never hand-pick shade arrays or override `--color-*` CSS variables. The seed is the one hex an app writes, with `// design-check-ignore-next-line color-value: <reason>` on the line above |
| Harmony & spot | `harmony: 'monochromatic' \| 'complementary' \| 'analogous' \| 'tetradic'` and optional `spot: '#rrggbb' \| null` in the same call (or `harmony`, `sidebar`, `ground` on `applyTheme` / `applyThemePreset`) | Defaults to `'monochromatic'` (ADHD-first calm). Primary controls (`primary`, `accent-mark`, `accent`, `ring`) and row selection (`selected*`) stay on the brand hue `H` across all four harmonies, except that a seed inside the error red band (hue 3° to 51°) has its action hue turned to the nearer edge of the band, so that a primary action never reads as a delete; the seed stays the brand colour. The harmony assigns hues to `spot*` (`H+180°` in comp/tetradic, `H-30°` in analogous, `H` in mono, kept clear of error red) and `--color-harmony-1..4` (3:1 marks kept clear of error red, consumed by previews and categorical charts; mono/comp charts also add shapes/dashes/patterns for WCAG 1.4.1), and writes `data-harmony`. Omitting `spot` derives it from the harmony (`null` turns it off; `#rrggbb` sets a custom spot) |
| Light and dark | nothing more: the two calls above | The system's until the person chooses «Light theme», «Dark theme» or «System theme» in the palette; kept under `storageKey`. No app draws a switch for it |
| Corners | `shape: 'square' \| 'sharp' \| 'soft' \| 'round'` on the theme | 0/0/0px, 2/4/6px, 4/6/10px (default) or 6/10/14px. Never a radius of the app's own |
| Density | `applyDensity(root, 'compact' \| 'normal' \| 'large')` (or `density` on `extendTheme` / `applyThemePreset`) | The heights of controls and rows, and their padding; with a finger a row and a text field are at least 44px tall, and every other control is drawn at least 36px with a 44px area to press around it |
| Profiles | `PROFILES`, `profileById(id)`, `profileTone(id)`, `profileMotion(id)` and `themeProfile(theme)` from `@acaprino/sigrid`; `profile` on `extendTheme` / `applyThemePreset` | A named position of the sensory dials a theme leaves open: `calm`, `balanced` or `vivid`, each a colour tone, a motion preset and a first sound volume. «Calm» is a setting, not a look: it goes with any theme. A theme starts from the profile whose tone is its own; an app names another only for a reason of its use (long quiet work, short lively sessions). See [Profiles](docs/reference.md#profiles) |
| Type | `applyFont(root, id, { iconStroke })` for the interface, `applyHeadingFont(root, id, weight, stretch)` for titles, `applyNumericFont(root, id, { stretch })` for numeric figures | The optional icon stroke defaults to 1.5px and can be set with the face to match its weight. `applyNumericFont` separates tabular figures (`Metric`, `Count`, `ProgressRing`, numeric `TableCell`, `Text numeric`, `Chart`, `ItemRow` numeric facts/meta, `DayStrip` notes) from prose (`--font-sans`) and code (`--font-mono`). The sizes are 12, 13, 14, 16, 18, 20 and 24px (plus 30/40px for `ArticleHeader`, large `Prose` and hero figures) and the weights 400, 500 and 600, through `Text` and `Heading`: no size or weight is written. Twelve OFL faces (`BUNDLED_FONT_IDS`) ship in `fonts.css`: `instrument` (default), `plex`, `inter`, `lexend`, `atkinson`, `nunito`, `figtree`, `archivo`, `serif`, `exo`, `chakra` and `mono`; any other id of `FONTS` is drawn where the app brings its files, or falls back along its stack |
| Icons | `IconProvider pack={…}` from `@acaprino/sigrid` around the app root (optional: defaults to `DREAMDIVER_ICONS`) | Apps ask `<Icon name="…" />` for a semantic meaning, never importing raw SVGs. Seven optional zero-cost entries ship alongside the built-in `DREAMDIVER_ICONS` default (`@acaprino/sigrid` / `/icons-dreamdiver`): two other Sigrid originals (`NEOTOKYO_ICONS` `/icons-neotokyo`, `XIOX_ICONS` `/icons-xiox`) and five shadcn-aligned packs (`LUCIDE_ICONS` `/icons-lucide`, `TABLER_ICONS` `/icons-tabler`, `PHOSPHOR_ICONS` `/icons-phosphor`, `HUGEICONS` `/icons-hugeicons`, `REMIX_ICONS` `/icons-remix`). Both `<Icon>` and every built-in control's chrome switch together; apps staying on `DREAMDIVER_ICONS` pay zero bytes. **No cross-pack fallback:** every official pack maps all 261 semantic meanings and 18 chrome glyphs natively from its own set (exact match or closest semantic/graphic glyph from that same pack) so choosing pack X always renders X. App-root choice only; never draw a user picker for icon packs |
| Motion | `applyKeptMotion(KEPT)` in the entry file, `useKeptMotion(KEPT)` into `MotionProvider`, `MotionChoice` in the settings, `useMotionCommands(KEPT)` for the palette | Off until the app or the person turns it on; the person's choice, kept between visits. `MotionChoice` takes its words from `WordsProvider` (or `text`) |
| Sound | `useKeptSound(key)` into `<InteractionSound {...sound} pack={THEME.soundPack} />`, mounted once inside `CommandsProvider`, and `SoundSettings` in the settings | Off until the person turns it on. The sounds answer what a command or a control does (`commit`, `toggle`, `delete`, `reject`, `undo`, `detent`, `cue`): an app plays none by hand. Seven procedural Web Audio packs (`pack` on `InteractionSound`/`SoundSettings`, `themeSounds(theme)`) ship in core with zero audio bytes — all interaction sounds are synthesized by Sigrid's own Web Audio engine |
| Words and locale | `WordsProvider words={WORDS_BY_LANGUAGE[language]} locale={LOCALE_BY_LANGUAGE[language]}` around the app, and `document.documentElement.lang = language` | The toolkit speaks English (`DEFAULT_WORDS`) and Italian (`ITALIAN_WORDS`) by itself: an app chooses the language and translates nothing of the toolkit. Date fields, `Schedule`, `Heatmap` and default statistical chart numbers inherit the provider's locale, and its week start. `MotionChoice` and `SoundSettings` take their words from the provider too; the other choices of the look take `text`, ready by language in `LOOK_TEXT_BY_LANGUAGE` (`/assemblies`). Pass the component's `locale` or formatter for an override. |

An action a person can take back is wired in one way. Declare it with its `undo`, and route every such action to
the notices once, at the root:

```tsx
useCommand({ id: 'item.archive', label: 'Archive', keys: 'E', run: () => archive(item), undo: { label: `Archived: ${item.title}`, run: () => restore(item) } })
useInteractionUndo({
  onOffer: (entry) => setNotices((list) => [...list, { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } }]),
  onConsumed: (entry) => setNotices((list) => list.filter((notice) => notice.id !== entry.id)),
  onFailed: ({ id, label, undo }) => setNotices((list) => {
    const failure: ToastItem = { id, kind: 'error', text: `Could not undo “${label}”.`, undo: { label: 'Retry undo', onClick: undo } }
    return list.some((notice) => notice.id === id)
      ? list.map((notice) => notice.id === id ? failure : notice)
      : [...list, failure]
  }),
})
// …and <Toasts items={notices} onDismiss={…} /> beside the frame
```

Return the write's promise from `Button onAction` or the command's `run`. Throw, reject or return `false` when the
write fails. On success Sigrid can show its confirmation and offer Undo. A failed undo stays available for another
attempt. The starter's [`App.tsx`](agents/starter/src/App.tsx) wires up the notice and its retry action.

## How to build a screen

When a task spans views or states, identify what the person follows and what changes around it. Use the same
source for the reference in each view. Before finishing, follow one item through the transition and check that
you can still identify it. See [Keep a reference across views](docs/patterns.md#keep-a-reference-across-views)
and the bill review and receipt in [Pocket Ledger](agents/examples/wallet.tsx).

1. Start from `AppShell` — or `ThemeShell` (`@acaprino/sigrid/layout`) when an app follows a theme's preferred frame (`theme: ThemePresetId | ThemePreset`, or an explicit `frame: FrameDef`, no hidden default) — and fill only the regions the screen needs (`docs/patterns.md` says what goes where). `ThemeShell` takes brand, places, tools, status (placed in `AppShell status` under the bar), inspector and content once, allows overriding any `FrameDef` field as well as per-place `measure`/`ground`, falls back from `tabs` to `sidebar` above five places, keeps `sidebarExtra` reachable with the same `DrawerButton` → `Drawer` gesture across `rail`/`tabs`/`drawer`, and converges on narrow frames (`useAppShell().sidebar === 'drawer'`) to `PageHead` + `BottomTabs` (up to five places) or `Drawer`. Choose
   the navigation before the screens (`docs/patterns.md`, «Choosing how to move around»): one part holds the places of
   the app, the same places on a computer and on a phone. The
   frame measures its own width and gives way by itself: do not write breakpoints for the sidebar or the inspector.
   It has two forms: with lines (the default) or `frame="sheet"` (Xiox's: the work area one sheet on the window's
   ground). Lay a region out inside with `Panel`.
   In a Tauri app (desktop and mobile), mount `<TauriNative />` (or `useTauriNative`) from `@acaprino/sigrid/tauri`
   once at the app root to automatically wire host markers and overscroll lock (`useNativeHost`), Android Back
   overlay dismissal and double-press root exit (`useBackNavigation`), auto-subscribed mobile interaction haptics
   (`useHaptics`), and mobile system-bars theme + ground sync (`set_system_bars`), while taking desktop window
   controls (`DRAG_REGION`, `useWindowControls`) and native file/message dialogs (`createNativeDialogs`, keeping
   forms and irreversible questions in Sigrid `Dialog` and `ConfirmDialog`) from the same entry; it is page side only
   (inert in browsers), and the native skeleton (`InsetsOwner.kt`, `tauri-plugin-haptics`, `set_system_bars`,
   `TAURI_PERMISSIONS.mobile`) is the tauri-app-builder plugin's.
2. Take every control from the toolkit, each from the entry of its level: `@acaprino/sigrid/primitives`,
   `/components`, `/layout` (the frame) and `/assemblies`; the main entry, `@acaprino/sigrid`, holds what does not
   draw (themes, density, words, motion, media queries). The catalogue says which entry exports each name: do not
   guess it. Optional heavy parts have entries of their own (`/table`, `/virtual`, `/reorder`, `/widget-grid`, `/avatar-picker`, `/rich-text`,
   `/graph`, `/terminal`, `/dock`, `/code`, `/chart`; the graph also needs `@import "@acaprino/sigrid/graph.css"`; the terminal brings
   xterm's stylesheet itself, so an app imports none; a terminal keeps its keys, and the ones the app keeps are `appKeys`).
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
   browser's Back and `sigrid-look` reach it.
5. Run the check (below) and fix what it finds. Then, if the project lets you run the app on this machine, run
   `sigrid-look` on its pages (below, «The page as drawn») and look at the screen in a browser, wide and at 390px; if
   it does not, say that you did not.

## Interaction philosophy (for developers and coding agents)

Sigrid keeps interfaces **ADHD-first, visceral and calm** without asking developers or LLMs to wire ad-hoc event buses,
timers or animations by hand:

- **One semantic bridge (`InteractionProvider`, mounted by `CommandsProvider`)**: declare user actions once with
  `useCommand({ id, label, keys, keywords, href, cue, undo, tone, run })` (sync or async) and bind buttons directly with
  `<Button command="item.archive" />` (syncs `disabled`, `aria-pressed`, async busy state, and keyboard/palette pulses
  automatically). `CommandPalette` fuzzy-matches declared or explicit `commands` (labels, camelCase initials, `keywords`
  and nested `children` pages with breadcrumbs and `Backspace`), surfaces recent picks (`defaultRecent`, `recentLimit`),
  and shows calm non-looping in-row progress for async `run`/`onSelect` promises (staying open with an error mark on
  refusal/rejection). For local actions that are not global commands, prefer `<Button onAction={...} cue="..." undo={...} confirmText="Saved">`
  over manual `loading` state and `try/catch` boilerplate, and opt into `morph` when an async button should contract
  into a busy spinner capsule and settle in success green with a drawn check without shifting siblings (R14). For
  destructive or high-stakes actions that should not need a modal dialog, add `hold` (`<Button variant="destructive" hold holdText="Keep holding…" onAction={...}>Hold to delete</Button>`, 900 ms
  pointer or Space/Enter hold with progressive fill sweep) or use `<SlideToConfirm>` (`@acaprino/sigrid/components`,
  1:1 thumb drag with detent and spring snap-back). Opt-in button and control micro-interactions stay strictly off until
  requested: `Button pop` (radial burst + filled icon on `aria-pressed="true"`), `Button disabled disabledReason="..."`
  (anchored info tooltip + `reject` feedback explaining why it is unavailable), `Button glass={true | 'light' | 'dark'}`
  (translucent frosted control over photos/media with opaque fallbacks), `CopyButton confirmFill`, `Switch bouncy` (elastic
  spring in `Rich` when `effects.bounce` is on), `PinInput` (segmented OTP/PIN with `FormField errorKey` shake recoil),
  `SpeedDial` (`+` → `×` fanned 2–5 quick actions), and `origin` on `Dialog`/`DialogContent`/`SheetContent`/`NavPages`
  for FLIP container-transform expansion from the trigger element. `CommandsProvider` emits typed lifecycle events (`start`,
  `commit`, `reject`, `undo`, `cue`, `detent`) with the true `source` (`keyboard`, `palette`, `pointer`, `program`) and
  an auto-derived `tone`, and blocks duplicate triggers while an async action is busy. `FormField` error changes,
  `PinInput` recoil, `Slider` step/boundary moves, `SlideToConfirm` and `SwipeDeck` threshold crossings emit
  `reject`/`detent`/`commit` automatically.
- **Undo (R12)**. Attach `undo: { label, run }` to `useCommand` or `Button onAction` for reversible actions. At the app
  or shell root, connect `useInteractionUndo` to `Toasts` with `onOffer`, `onConsumed` and `onFailed`. The hook keeps
  up to ten entries, leaves refused reversals available and binds `Z` outside text fields and `ownKeysIn`.
- **Distant cues over prop drilling (`<Count cue>` and `useInteractionCue`)**: link an action to a distant counter or
  section by naming a `cue` on `useCommand` or `Button onAction` (or calling `useInteraction().cue(name)`), and pass
  `cue="archive"` directly to `<Count>` (or subscribe with `useInteractionCue(name, …)`). Repeated cues within
  `CUE_COOLDOWN_MS` (160 ms) coalesce into one calm reaction, and stay still under reduced motion.
- **One hook for shell, audio and native feedback (`useInteractionEvents`, `InteractionSound`)**: mount
  `<InteractionSound {...sound} />` (or `useInteractionSound`) once at the root for opt-in Web Audio feedback.
  Keep the choice with `useKeptSound(storageKey)` and pass it to `SoundSettings` from `@acaprino/sigrid/assemblies`
  in Look settings. People can preview the built-in library, set the volume and choose a sound or silence for each event.
  For custom or native feedback, subscribe via `useInteractionEvents` /
  `useInteractionFeedback` from `@acaprino/sigrid/tauri` (which sends only serializable fields and loads nothing of
  Tauri in a browser). Never invent parallel custom event buses or cross-component `useEffect` chains.
- **Typed command and cue ids (`SigridCommands`, `SigridCues`) & `sigrid-check`**: an app can augment
  `declare module '@acaprino/sigrid' { interface SigridCommands { 'item.archive': true } interface SigridCues { 'archive-count': true } }`
  so `useCommand`, `<Button command cue />`, `<Count cue />`, `KeyHints`, `useInteractionCue` and `useInteraction().cue`
  autocomplete and fail typecheck on typos (falling back to `string` when not augmented). `sigrid-check` also enables
  `command-with-onclick` by default to catch `<Button>` elements that pair `command` or `onAction` with a parallel
  `onClick` handler.
- **One solid action in sight, watched while you build (R3)**: every solid `Button`, `ToolbarButton` (`variant="default"`) and `FocusCard` primary action is counted in
  its region (the screen's `AppShell`, a `Dialog`, a `Sheet`, a `Popover`, `CommandPalette`, `FilterPopover`, a notice; `data-primary-region` marks one of the
  app's own). Menus (`DropdownMenu`, `Menubar`) stay flat and neutral with zero solid buttons allowed (`tone: 'delete'` marks destructive commands in red). A region that breaks R3 says so once in the console, with the names of the buttons, and
  `window.__sigridPrimaryActions.conflicts()` gives the same to a test. Nothing is counted in production. Fix it by
  making all but one `outline` or `ghost`; never silence it with `data-primary-free`, which is for a gallery of buttons.
- **Monotonic surface elevation, watched while you build (R4)**: elevation climbs in one direction only — sunken chrome
  (`paper-2`: sidebar, Kanban lanes, segment track, code blocks) → base page (`paper`) → raised cards (`raised`: `Card`,
  `PreviewCard`, `Metric`) → `overlay` → `popover`. A feed of cards may lie on the sunken ground instead of the page
  (`AppShell ground="quiet"`): the ladder still climbs. `Card` is always a single raised surface (`bg-raised shadow-xs`);
  never place a sunken `bg-paper-2` tray, a quiet `Metric`, or another `Card` inside a raised card — separate internal
  sections with space (`Column`) or a hairline (`Separator`), and compose gallery/preview tiles with `PreviewCard` from
  `@acaprino/sigrid/components`. In dev, `window.__sigridSurfaces.conflicts()` detects inverted or nested surfaces and
  warns once in the console (silent in production; inert gallery stages mark `data-surface-free`). `sigrid-check` also
  enables `surface-nesting` by default.
- **Native feel on desktop and mobile (the five tests)**: every interactive surface answers on touchdown with opaque
  pressed tokens (`accent-active`, `accent-mark-active`, `destructive-active`), `touch-action: manipulation` and no
  iOS callout; direct gestures (`NavPages` edge-swipe back, `Sheet` grabber pull, `SheetPile`, `ItemRow swipe`) track
  the finger 1:1 and settle on the calm spring without jumping; tapping the active tab of `BottomTabs`, `ToolbarTabs`
  or `PillBar` calls `onReselect` and scrolls the view back to top; text fields step up to 16px (`pointer-coarse:text-base`)
  on touch so iOS WKWebView never zooms; full-screen and desktop shells lock document overscroll while keeping
  `overscroll-contain` on inner panes.
- **Text selection (web vs native shells)**: chrome (`TitleBar`, `Sidebar`, `Toolbar`, `StatusBar`, `Footer`,
  `BottomTabs`) and interactive controls (`Button`, `Tabs`, `Select`, `Tree`, `Checkbox`, `RadioGroup`, `Switch`, menus)
  stay non-selectable everywhere. In a browser tab (`AppShell` without `desktop` or `html[data-native-host]`), the work
  area (`app-shell-content`) and `inspector-body` stay selectable like a web page. In a native desktop or mobile shell
  (`AppShell desktop` or `html[data-native-host]`), the whole frame stays native-like (`user-select: none`) except
  text-bearing components (`input`, `textarea`, `RichTextField`, `CodeView`, `Prose`, `MarkdownBlocks`, `Message`,
  `ResponseStream`, `Transcript`, `Dictation`, `Reasoning`) and explicit opt-ins: `<Text selectable>`, `<Text mono>`, `<Column selectable>`,
  and `DescriptionList` items with `code` or `selectable` (pass `selectable={false}` to opt out explicitly, even on the
  web). Never write custom `user-select` CSS or classes in an app.
- **Inspectable by agents and tests (`window.__sigridInteractions`)**: while mounted, the bridge retains the last fifty
  events (`events()`) and unresolved command/cue bindings (`orphans()`), so Playwright and coding agents can assert
  keyboard → command → undo/cue chains directly.

### ADHD-first flow principles

Apply these five flow rules alongside R1 to R14 on every screen you design or change (see the showcase's **ADHD in practice** chapter):

1. **Zero-loss continuity & instant resume**: auto-save drafts instead of showing blocking "Discard changes?" modals or `window.confirm()`; leave a visible return anchor after interruptions; keep prior choices visible in multi-step flows and carry the identifying reference across views.
2. **Capture-first start, ≤5 choices, anticipatory previews & single-step walkthroughs**: let a person save with one field and refine later; cap visible primary options per group (`ToggleGroup`, `BottomTabs`, `ToolbarTabs`, quick choices, and open `Inspector`/settings controls per R13) to 5; never end an empty state or flow at a dead end (name one clear next action). **Anticipatory preview**: when an option changes appearance or behaviour (colour harmonies, themes, shapes, density, modes), show a compact live preview *inside* each option before clicking (e.g., actual colour combo dots on harmony choices) — never force users to click blindly through abstract labels to find out what a choice does. For tutorials, onboarding, and interactive illustrations, present **one concept and one interactive stage per single viewport** (never two demos side by side, walls of theory cards, open code blocks, or a "Show all" dump): put progress + quick step jump at the top, code/details inside closed `Disclosure` folds, and fixed `Previous` / `Next` navigation at the foot (`docs/patterns.md`, «Single-step guided flows»).
3. **Unified sensory profile & clean completion**: coordinate colour `tone`, `MotionChoice` and `SoundSettings` without hand-played sounds; make completing a task feel distinct from an ordinary save; coalesce rapid `<Count cue>` bursts calmly.
4. **Concrete time & non-trapping waits**: lead with human time anchors ("in 20 min", "tomorrow 9:00") before raw timestamps; skip loading spinners under 300 ms; run long jobs in the background with progress rather than locking the screen.
5. **Shame-free flows & focus shield**: never paint overdue counts or backlogs in destructive red (`tone="danger"` / `variant="destructive"` is strictly for irreversible deletes and real failures); validate fields only after a user gesture (blur/submit); silence non-urgent pings during focus states.

## The rules that are broken most often

The whole list is in `DESIGN.md`. These are the ones an agent breaks first.

- One solid primary button on a screen, and a solid red one only to delete. Every other action is `outline` or
  `ghost` (R3). Reserve `Button variant="link"` (permanent underline) strictly for inline links inside prose sentences;
  standalone navigation links below cards or sections use `Button variant="ghost" edge="start"`.
- Keep the Home and `Sidebar` quiet and non-duplicative: never repeat sidebar destinations as clusters of pill buttons
  inside Overview cards (make each whole entry `Card` a single link with `href`/`onClick`), never duplicate toolbar
  inspectors inside page content, and place `<Count>` badges on sidebar rows **only for actionable queues** (unread,
  inbox, due) — never for static catalog/section totals (R5). Keep every `Inspector` and settings panel to 4–5
  essential choices upfront and fold secondary controls into closed `Disclosure` sections (R13).
- One protagonist on a screen: the figure or the title the screen is about, at the display size, first in the
  content, with everything else at the size of a row. A screen of parts that are each correct and all the same size
  (a title, three cards, two buttons) has nowhere for the eye to stop, and on a phone it is the first thing a person
  feels. Use `ProgressRing size="lg"` for a figure with a target, `Metric size="lg"` for a figure alone, and put the
  rest in a plain `ItemList` (`docs/mobile.md`, «The protagonist»; `agents/examples/plate.tsx`).
- R14 holds inside a screen too: the frame holds still and only the content changes (`docs/patterns.md`, «The frame holds still, the content
  changes»): the head with its tools and filters and the bar at the foot keep their place and their height through
  every filter, sort, search and scroll; the same anchor is at the same place on every item; what opens takes room
  that is already there; one line always names the part in sight; and every change the person caused is seen where
  they caused it, after the gesture and never on a timer. Check it by changing the content five ways and watching
  what is not content: anything that moved is the defect.
- A list scanned many times a day is ordered by taking away and lining up, never by styling: every row the same
  height (a title of one line, one line under it), that line in fixed columns (`ItemRow ledger`: when, where with
  its dot, one mark), two answers and one optional mark with the rest in the row's page, titles at one quiet weight
  with colour only for «today», each group an `ItemGroup variant="raised"` (one card, hairlines between its rows;
  `variant="quiet"` inside a card or a sheet; never a card for each row),
  the group's heading kept in sight while it scrolls (`ItemGroup sticky`), and a head with its filters that neither
  scrolls away nor pushes the list when a tool opens (`docs/patterns.md`, «A list read at a glance»). Labels as
  buttons in a row, details that wrap and rows of different heights are the first signs it is broken.
- A feed of cards (a meal, a trip, an article each) is made of the card's own parts, never of a `Cluster` and a
  `Heading` inside a bare `Card`: `media` is its picture (a `Picture`, to the card's edges, `mediaSide` `top` or
  `start`), `title`, `description` and `end` its head, `onClick` or `href` the press of the whole card, and what it
  holds a `DescriptionList values="end"`. The feed lies on `AppShell ground="quiet"`; a view of rows or figures keeps
  the page (`docs/mobile.md`, «A feed of cards»; the plan of `agents/examples/plate.tsx`).
- On a narrow frame (`useAppShell().sidebar === 'drawer'`) a screen begins with its own name: give `AppShell
  titleBar` a `PageHead` (`title`, `description`, `end` for one or two actions, and under them what belongs to the
  whole screen) in place of the `TitleBar` with `ToolbarBrand`, which stays on a wide frame. The days of a week to
  choose from are a `DayStrip` (`items` with `label`, `note`, `today`), in that head on a phone (`docs/mobile.md`,
  «The head of a screen»; `agents/examples/plate.tsx`).
- The accent is for the primary action, add actions, the current selection, what is on (checkbox, radio, switch,
  slider), the icons of the main views, progress and focus. Everything else stays neutral (R2).
- A theme has a second colour, the spot, for what asks for attention now and is neither the action nor a status (today,
  unread, what is due, what is running, what is new): `Badge tone="spot"`, `Dot tone="spot"`, `Text tone="spot"`. The engine works
  it out from the active colour-wheel `harmony` (`monochromatic` default: `H`; `complementary`/`tetradic`: `H + 180°`; `analogous`: `H − 30°`,
  always kept clear of error red; or a custom `#rrggbb` / `'none'`) and holds its contrast (`4.5:1` / APCA 65 on fills, `3:1` on `--color-spot-mark`). Never
  for structure, never for a second primary action. Primary controls (`primary`, `accent-mark`, `accent`, `ring`) and row selection (`selected*`) stay
  on the brand hue `H` across all four harmonies (a seed inside the error red band, hue 3° to 51°, turns its action
  hue to the nearer edge of the band, so Save never looks like Delete). The toolkit draws the spot mark by itself where a thing asks for attention: the dot of a row not
  read yet, a fact that says «today» (`ItemFact tone="accent"`), the mark of today in `Calendar`, `DayStrip` and `Schedule`. To see the colours
  that go with a colour before choosing: `npx --no sigrid-colors '#00857a'` (all four harmonies and every token as the
  engine draws it in light and in dark), or `--base '#e8f0ff'` for the accents that go with a page colour.
- A field or an outline button has a border; a raised surface (card, preview tile, menu, sheet, toast) has a shadow
  (with a `1px solid CanvasText` fallback border under `forced-colors`). Never both on one element, and never invert
  elevation by putting `bg-paper-2` or another `Card` inside a raised `Card` (R4). For visual preview tiles in a grid,
  use `PreviewCard` from `@acaprino/sigrid/components`.
- Match field weight to context (`outline`, `soft`, `quiet`, plus `FieldGroup` and `FieldDefaults` from
  `@acaprino/sigrid/components`): use `outline` (`border-input` hairline; 3:1 when `controls: 'strong'`) for standalone forms on open ground (login, signup,
  settings forms); use `soft` (`bg-ink/6`, light borderless fill) for standalone stacked mobile forms that should stay
  airy without dark rectangles; use `quiet` (borderless at rest) only when another frame already anchors the control —
  toolbar pickers, inline editable titles, and dense metadata/mobile sheets inside `FieldGroup` (`variant="raised"` on a
  page or narrow cover sheet; `variant="quiet"` flush hairline rows inside a `Card`, `Sheet`, `Dialog`, or inspector).
  Wrap a form section in `FieldDefaults` (or set `variant` on `FormField`) instead of repeating `variant` on each field.
- No colour written by hand, no Tailwind palette class (`bg-red-500`, `text-gray-600`): colours come from the theme
  engine through the tokens. A colour the user gave to a thing (a project, a label) is an 8px dot, never a fill (R10). A colour the app
  itself gives to a part goes through that part's `color` prop (the owner's rule of 2026-12-02; `Button`,
  `Badge`, `Checkbox`, `Switch`, `RadioGroup`, `Slider`, `Progress`, `ProgressRing`, `ProgressSegments`, `LevelMeter`,
  `Waveform`, `AudioPlayer`, `Dictation`, `Sparkline` and `Steps` take it), never through a class or a style.
- Radii default to `soft` 4/6/10px through the tokens (a theme may choose `square` 0/0/0, `sharp` 2/4/6 or `round` 6/10/14); a 4px spacing grid; interface text sizes 12, 13, 14, 16, 18, 20 and 24px; weights
  400, 500 and 600; icons 16 or 14px (R7).
- Keep interface surfaces clear. Blur belongs inside `Thumbnail` image previews and opt-in `Button glass` controls placed
  over photos or media (which fall back to opaque surfaces under `prefers-reduced-transparency` and `forced-colors`). No
  gradient, emoji in the interface, decorative icon or idle looping animation; the only toolkit-owned busy loop is an
  explicit opt-in `Button morph` while its promise runs (static under reduced motion). Window glass comes from a theme's
  `material` (`'glass'` by default; `'solid'` opts out; the window's own material behind the page's ground), never drawn by
  hand in an app.
- Motion only after a gesture, or following live data the app shows (a `Count` with `rolling`, a `LevelMeter`, a live
  `Waveform`, the wave and the halo of a `Dictation`, the arriving words and pixel mark of a `ResponseStream`, the new rows of an animated `ItemList`), and only when the app turned it on (`animated`, or `MotionProvider`); never an idle
  loop; everything works with it off. How it moves is the app's choice, once for the whole page: the curve (`fluent` at first, or
  `ease-in-out`, `ease`, `ease-in`, `ease-out`) and the pace, with `applyMotionFeel` or `MotionProvider`'s `ease` and
  `pace`. No part writes a time, a distance, a scale or a curve of its own: every movement is named in the registry
  (`src/internal/motion-registry.ts`, `MOVEMENTS`, including opt-in `button-morph`, `pop-burst`, `switch-bounce`,
  `speed-dial` and `screen-expand`) and reads `--motion-t-<name>`, so a person can turn it off or change
  its speed; a new part names its movement there first. What changes place or size after a gesture (a sheet of a
  `SheetPile` rising, the pill under the chosen item) moves on the calm spring (`MOTION_SPRING`, in CSS
  `--motion-spring` and `--motion-spring-ms`), with no bounce to see. The owner's rule of 2026-12-02: times go up to
  400 ms for rare moments, the lively spring (`--motion-spring-lively`) is only for a thing turned on, a completion
  and the end of a path, and the opt-in bouncy spring (`--motion-spring-bouncy`, `switch-bounce`) plays only on `Switch bouncy`
  in the `Rich` preset when `effects.bounce` is enabled (settling calmly otherwise). A movement swept from the keyboard many times a day is still until the person turns it on.
  What appears, leaves or changes colour stays on the short tweens. An app offers the person's choice with
  `MotionChoice` (a preset, each movement, each behaviour), kept with `useKeptMotion` and `applyKeptMotion`: it draws
  no motion switch of its own.
- Sound and speech are the toolkit's parts, never a player or a recorder of the app's own (`/assemblies`): a recording
  is an `AudioPlayer` (a card of its own, or `plain` inside a `Card` or a message), what was said is a `Transcript`
  (the app gives it a height; the player's `onTimeChange` is its `time`, and its `onSeek` calls the player's `seek`),
  and words spoken instead of typed are a `Dictation`. `Dictation` listens to nothing itself: spread `useDictation()`
  into it for the browser's microphone and speech recognition, or pass `listening`, `levels`, `text` and `interim`
  from the app's own transcription where the browser has none (`supported.speech` is false in many embedded
  windows). Its button is `outline`, and solid (`primary`) only where dictating is the screen's one action (R3). A
  speaker's colour is a dot beside the name, never a fill (R10). The waves move only with motion on: the words, the
  state and the time always say what is going on.
- Every navigation row, section heading and menu entry has an icon from `Icon`, by one of Sigrid's names, and an
  empty slot where there is none (R6). Check the icon and label together at their rendered size. Use the component's
  text role and the shared stroke. Correct optical weight in Sigrid's set so the same icon works across apps.
  The logo of a service, a framework or a library is content, not an icon: it is
  a `Logo` (or the `image` of a `TreeNode` or a `GraphNode`), with one of Sigrid's icons as its fallback, and never
  stands for an action or a kind of thing.
- An app never looks for a part by its attributes (`document.querySelector('[data-slot=…]')`, `[role="treeitem"]`) and
  never wraps a part in a raw element to reach it: the focus goes back with `focusContent()` (the frame's content) or
  `focusCurrent(region)` (the current row of a `Tree`, a `DataTable`, a list), and a refused form with `focusInvalid()`
  (its first field in error, in the dialog on top), from `@acaprino/sigrid`; a page puts the
  focus on its title with `Heading ref tabIndex={-1}`; a button that cannot be pressed says why with
  `Button disabled disabledReason="…"` (never a `<span title>` around it).
- Sides are logical: `ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`, `text-start`, `border-s`, never `pl-`, `mr-`,
  `left-`, `text-left`, so a language written from the right mirrors by itself. A physical side only where the side
  is the meaning.
- With a finger a row and a text field are at least 44px tall, and every other control (a button, a segment, a box,
  a switch) is drawn at least 36px (`--touch-control`) with an area of 44px (`--touch-target`) to press laid around
  it (`.touch-area`), so that a press never needs a larger drawing (the owner's rule of 2026-11-28). The text of a row,
  a button and a paragraph steps up to 16px (the line under a title to 14px) and every text field is 16px so iOS never
  zooms: the toolkit's components do it by themselves; a part added to the toolkit does it with `pointer-coarse:min-h-11`
  on a row or a field, `touch-area` on a control, and `FIELD_TEXT` (`pointer-coarse:text-base`). Solid fills press with opaque tokens (`active:bg-accent-active`,
  `active:bg-destructive-active`, `active:bg-accent-mark-active`), never `active:opacity-*` or `/80` alpha fades.
- The words a toolkit component says by itself come in every language Sigrid speaks, English and Italian
  (`WORDS_BY_LANGUAGE`, with the locale of each in `LOCALE_BY_LANGUAGE`). An app chooses its language at its root,
  passes both to `WordsProvider`, sets `document.documentElement.lang` to it, and translates nothing of the toolkit.
  A language the suite needs and Sigrid does not speak yet is added to Sigrid, whole (every key of `Words` and every
  text pack of `/assemblies`), for every app: no app translates the toolkit on its own (the owner's decision of
  2026-12-06).
- Light, dark and the system's look are chosen from the palette, the same in every app: `useSchemeCommands` inside
  `CommandsProvider`, and `applyKeptScheme` in the entry file (`docs/reference.md`). No app draws a switch for the scheme.
- An action that can be taken back is done at once and offers Undo in a notice (`Toasts`); do not ask to confirm it.
  One that cannot is asked first with a `ConfirmDialog`, never with a window of the app's own.
- A control that is on every page, or in every state, never changes place: a two-state switch stays where it is in
  both states (a `ToggleGroup`, at the start of its row), the tools of the bar and the bar at the foot stay put, and a
  tool a view lacks keeps its place empty (`ToolbarButton absent`), it is not left out.
- Long text read whole (an article, a wiki or help page, release notes) is a `Prose` in a `Column width="prose"`,
  or a `MarkdownBlocks variant="article"`, with an `OnThisPage` in the inspector (`docs/patterns.md`, «A page of
  reading»). Inside `Prose` the text is bare written elements, the one place they are written. The compact scale of
  rows, notes and messages is not for a page of reading.
- A page that is the whole screen of reading (an article, a page of a wiki, of a handbook) is a `ReadingLayout`
  (`@acaprino/sigrid/layout`): `header` an `ArticleHeader` (kicker, name, lead, one line of facts), the text a
  `Prose size="lg"` or a `MarkdownBlocks variant="article" size="lg"`, `index` an `OnThisPage`, `aside` an `Infobox`
  and the pages that link here, `footer` the `Footnotes` and a `PageTurn`. In the flow a sentence said again is a
  `PullQuote`, a callout a `Note`, text that is consulted a `TextColumns`, a note's mark a `FootnoteRef`. Do not set
  a title larger than `Heading size="page"` by hand: the reading scale (`text-3xl`, `text-4xl`) is `ArticleHeader`'s
  and the large `Prose`'s alone. The showcase's Almanac is a whole wiki made so.
- A height is the host's, never a guess: no `100vh`, `h-screen` or `h-dvh` around `AppShell` (it is as tall as what
  is seen, and keeps clear of the notch and the gesture bar by itself); a screen that must fit is `Page fit`, whose
  body gives way, never the document. Nothing is sized with the live `env(safe-area-inset-bottom)`: room at the foot
  is `--safe-area-max-inset-bottom` (`docs/mobile.md`, «Heights and orientation»).

## Check your work

Run the unified adherence audit from the folder whose `package.json` has `@acaprino/sigrid` among its dependencies (in a monorepo that is not always the app's own folder):

```bash
npx --no sigrid-audit                                          # sigrid-check + OKLCH theme/contrast + scale/RTL + ADHD flow checks
npx --no sigrid-audit --url http://localhost:5173/ --serve 'npm run dev'  # also runs sigrid-look in a browser (390px & 1440px, light & dark)
npx --no sigrid-audit --json                                   # structured adherence scorecard for agents and CI
```

You can also run the individual tools directly:

```bash
npx --no sigrid-check            # the sources in ./src against DESIGN.md
npx --no sigrid-check app/ui     # another folder
npx --no sigrid-check --json     # for a tool
```

`--no` keeps `npx` from looking for the command on the registry when the package is not installed there. The same
command is `node node_modules/@acaprino/sigrid/bin/sigrid-check.mjs`. It reads files and builds nothing.

It finds values written by hand where a token belongs: a colour as hex, `rgb()` or `oklch()`, a palette class, a
size in square brackets off the scale (`p-[7px]`, `rounded-[20px]`), a gradient, a `backdrop-blur`, an emoji, and in
CSS a font family that is not the system's. It also enables `command-with-onclick` (catching `<Button>` tags that mix
`command`/`onAction` with `onClick`) and `surface-nesting` (catching `<Card variant="quiet">`, `<Card>` inside `<Card>`,
`<Metric variant="quiet">` inside `<Card>`, and `bg-paper-2` inside `<Card>`) by default. Exit code 0 means none was found.

It does not find, so read your own code for them:

- a named class off the toolkit's scale: `rounded-xl` and above, `text-3xl` and above, `font-bold`, `font-serif`,
  `shadow-2xl`, `blur-*`, `animate-*`;
- a number, a colour name or a font in an inline `style`;
- a border and a shadow on the same element; the accent where it does not belong; a navigation row without an icon
  (more than one solid button in a region is said in the browser's console while the app runs, not by this check);
- anything of the layout, the contrast as drawn and the states: those are looked at in a browser.

A clean check is needed; it is not enough. Part of that list is measured on the page as drawn by the second check,
`sigrid-look` (below).

A finding that is right as it is (text that looks like a colour, such as an invoice number after a `#`; the one
colour that is the content) is marked on the line above, with its reason, and never by rewording what the user
reads: `// design-check-ignore-next-line color-value: an invoice number, not a colour` (in JSX,
`{/* design-check-ignore-next-line … */}`). An app keeps wider choices (files to leave out, a rule turned off) in a
`sigrid-check.config.json` in the same folder; its `rules` are laid over the toolkit's.

One rule is the app's to turn on: with `{ "rules": { "own-class": "error" } }` in `sigrid-check.config.json` the check
also reports every class written by hand (`className=`, `class=`, a `…ClassName` prop, `classList.add(`,
`setAttribute('class'`) and every stylesheet of the app, for an app that has no interface code of its own. It is off
by default, and every app turns it on: no app has interface code of its own (the first section). A stylesheet the app must keep says so with `/* design-check-ignore own-class: <reason> */`.

Two findings every app meets once, and marks: the brand seed colour given to `extendTheme`, `defineTheme` or `colorPalette` in the entry
file, and the one stylesheet that brings in Tailwind and the toolkit's theme. The starter and the editor's export
come with both marked. The check reads comments too: a colour written in a comment is found, so name it in words there.

### The page as drawn

`sigrid-check` reads the sources. `sigrid-look` opens the pages of the running app in a browser and measures what was
computed, so it finds what no reading of the sources shows. Run it when the project lets you run the app on this
machine:

```bash
npx --no sigrid-look http://localhost:5173/            # that page at 390px and 1440px, in light and in dark
npx --no sigrid-look URL URL --width 390 --scheme dark # several pages, the views named
npx --no sigrid-look --wait '[data-slot="app-shell"]'  # waits for that part before it measures
npx --no sigrid-look --serve 'npm run dev'             # starts the app with that command, and stops it at the end
npx --no sigrid-look --json                            # for a tool
```

It asks for nothing to be installed in the app. The driver comes with the toolkit and the browser is one the machine
has: Playwright's own where it was ever installed, or else Chrome or Edge; `--browser chrome`, or
`SIGRID_LOOK_BROWSER`, names another by its channel or by the path of its program. Only on a machine with none of
them does it stop (exit code 2) and name the one command that installs one; do not run that command unasked. It
needs the app running: with `--serve` (or `serve` in the config) it starts the app itself where the first page does
not answer yet, waits for it, and stops what it started; an app already running is used and left running. A view
narrower than 600px is a phone's: a finger, and the sizes the toolkit gives a coarse pointer. Exit code 0 means
nothing was found.

| Rule | What it finds on the page |
|---|---|
| `type-size` | text that is not 12, 13, 14, 16, 18, 20 or 24px (`text-3xl`, a size in a stylesheet) |
| `type-weight` | text that is not 400, 500 or 600 (`font-bold`) |
| `spacing` | a padding or a gap off the 2px half step of the grid (7px, 15px); an even value off the scale is not found |
| `radius` | a corner under the theme's smallest radius or over 6px more than its largest, that is not round |
| `inline-style` | a colour, a size, a space, a radius or a shadow written by hand in a `style` (a `var(--…)` is not; a colour of the data up to 44px is a dot or a swatch) |
| `contrast` | text under 4.5:1 on what is drawn behind it (3:1 from 24px; a label on a fill, 3:1 and APCA 65, as the engine holds it) |
| `clipped-text` | text cut by a box that hides what overflows it, with no ellipsis or clamp to show the cut, and a label wider or taller than its control (a label on two lines in a 36px segment) |
| `target-size` | in a phone's view, a control that answers a finger on less than 36px, counting the area the toolkit lays around it |
| `overlap` | two controls drawn over each other, neither inside the other (a chip's remove button under a button beside the field); the one underneath is named |
| `overflow` | a part that leaves the window or the frame sideways, and a page that scrolls sideways |
| `clipped-content` | a control, a label or a line of text cut by a box that hides what overflows it and does not scroll (a task cut by its widget); what is wholly hidden, inert or `aria-hidden` is not |
| `one-primary` | two solid buttons in a region (R3), where the page is not a production build |
| `surface-order` | a sunken tray or a card inside a raised card (R4), where the page is not a production build |

A finding names the page, the views it was seen in, the element with what it says and the part around it:
`… error type-size "15px" at p «Fifteen» in div[data-slot="column"] (390px light; 390px dark): …`. Find the words in
the code and mend the code there. Where the toolkit's own part falls short of its rule the finding is counted apart
as `known` (the summary says how many, `--json` lists them): it is not the app's to mend.

An app keeps its choices in a `sigrid-look.config.json` in the folder the command runs in: `pages` (the URLs, when
none is named: one for each place of the app), `serve` (the command that starts the app), `widths`, `schemes`, `wait`, `rules` (`"off"`, `"warning"` or `"error"` for each) and `ignore`, a list
of `{ "selector", "rule", "reason" }` for what is not the app's to mend (a map or a chart of a third party; with no
`rule`, every rule). An entry without its reason is refused. Pictures, canvases, frames, the terminal and the code
view are passed over by themselves.

It sees the page as it loads, which is why each place has an address. A screen behind an interaction (an open
dialog, a later step, a filled list) is measured by the same function from any Playwright script or test, once it
has opened the screen:

```ts
import { auditPage } from '@acaprino/sigrid/page-audit'

const { findings } = await page.evaluate(auditPage, { touch: true }) // `touch` in a phone's view
expect(findings.filter((finding) => !finding.known)).toEqual([])
```

An app with no browser tests of its own takes `page` from `import { chromium } from 'playwright-core'` (the driver
the toolkit already brought): `const browser = await chromium.launch({ channel: 'chrome' })`, a page of it, the
clicks that open the screen, then the lines above.

It does not see the states of a control (hover, focus, pressed), the accent where it does not belong, a navigation
row without an icon, or the hierarchy of the screen: those are still looked at. A clean look is needed too; it is
not enough either.

## Work on the toolkit itself

When working in Sigrid's repository, use the [internal maintainer review guides](maintainers/README.md). Before drawing, tuning or extending any icon set, follow its pack technical specification sheet in [docs/icons/README.md](docs/icons/README.md) and the **no cross-pack fallback axiom**: every official pack maps all `ICON_NAMES` and `CHROME_GLYPH_NAMES` from its own set (never falling back to `DREAMDIVER_ICONS` or another pack — when an upstream set lacks an exact match, pick the semantically or graphically closest icon from that same upstream set).

Keep the [component and design provenance register](docs/component-provenance.md) up to date in the same change
that adds, replaces or removes a source for a component, token, motion, icon, sound or other asset. Record the
upstream project and item, its direct link and known version or commit, the Sigrid file or symbol, and whether
Sigrid copied, adapted, integrated or drew inspiration from it. Keep licences and dependency pins in
[`THIRD_PARTY.md`](THIRD_PARTY.md).

In the repository of the toolkit: `npm run design:lint`, `npm run design:check`, `npm run typecheck`,
`npm run showcase:typecheck`, `npm run typecheck:test`, `npm test`, `npm run build`. Keep at most 100 cases across
Vitest and Playwright, including parameterized cases and browser projects. Cover user interactions in the showcase,
with focused Vitest cases for rare regressions and package contracts. Test what a part does (keys, focus, values,
states, what is announced). Review the appearance in the browser, including at 390px. After a change to a
component's props or comments, or to a function's arguments, run
`npm run agents`, which writes `agents/catalog.json` and `agents/examples` again (a test fails if they are behind); `agents/starter` is written by hand, and the
tests hold it to the types, to `sigrid-check` and to the project files of the editor's export; where nothing may be compiled, take `agents/`
from the artifact `agents` that a failed CI run keeps. A part that leaves the scale on purpose (a text size, a
radius, a padding, a mark as small as its datum) is named in `OWN_PARTS` of `bin/page-audit.mjs`, or `sigrid-look` reports
it in every app that shows it; a shortfall that waits to be mended is a line of `KNOWN` there. A part goes in the folder and the entry of its level
(`src/primitives`, `src/components`, `src/layout`, `src/assemblies`), imports from no level after it
(`test/layers.test.ts`), and is added to the table of names the code export reads (`showcase/editor/entries.ts`). A
component goes in the toolkit only
if it carries no concept of one app, and only when a function needs it: never to bring back an app's former look
(the first section). A new source file starts with a comment that says what it is: the catalogue
reads it. A dependency is
pinned to an exact version and listed in `THIRD_PARTY.md`. Work goes to `develop`; a merge of `develop` into `main`
is a release with a version of its own (owner, 2026-12-02: a version names one content): the release workflow raises it
by a patch, or by a minor or major step when the pull request has the label `release:minor` or `release:major`, writes
it in `package.json`, `package-lock.json` and the plugin manifests on `main`, tags `v<version>` and brings `main` back into `develop`. A
published version is never replaced, and its tag is never moved. Never change the version or create a tag by hand.

### Cross-page coherence and completeness

Whenever you add, rename, change or remove a toolkit capability (a frame or top-bar form, navigation pattern, theme,
look dial, icon pack, sound pack, font or component), update every showcase page, composer, builder surface and guide
that enumerates or demonstrates its siblings in the same change. Never update only `src/` and one demo page while
leaving composers, galleries, the builder or docs showing an older subset.

- **How to find every place before finishing:** grep `showcase/` and `docs/` for an existing sibling value (for example,
  grep for `'unified'` or `'sheet'` when touching frame/top forms, `'rail'` when touching navigation, or an existing
  theme id when touching themes) and verify each hit is updated — including option lists, miniature previews,
  live previews (e.g. mounting real `DocumentTabs` in `top="unified"`), and generated code snippets.
- **Surfaces to keep in sync by area:**
  - *Frames, top bars and navigation (`src/layout/app-shell.tsx`, `src/layout/theme-shell.tsx`, `src/frame.ts`):*
    `showcase/frame-composer.tsx`, `showcase/demos/layouts.tsx`, `showcase/nav-patterns.tsx`,
    `showcase/editor/model.ts`, `showcase/builder.tsx`, `showcase/editor/codegen.ts`, `docs/patterns.md`.
  - *Look dials, palettes, typography, motion and sound:*
    `showcase/look-panel.tsx`, `showcase/look-state.ts`, `showcase/colors-generator.tsx`, `showcase/typography.tsx`,
    `showcase/motion-gallery.tsx`, `showcase/sound-sets.tsx`, `showcase/editor/look.tsx`, `docs/reference.md`.
  - *Themes (`src/theme-presets.ts`):*
    `showcase/catalog.ts`, `showcase/theme-page.tsx`, the flagship `showcase/*-demo.tsx`, `showcase/overview.tsx`,
    `showcase/look-panel.tsx`, `AGENTS.md`, `docs/reference.md`.
  - *Components, primitives, assemblies and icon packs:*
    `showcase/catalog.ts`, `showcase/shell.tsx`, `showcase/demos/`, `showcase/previews/`, `showcase/editor/entries.ts`,
    `showcase/editor/catalog.ts`, `showcase/icon-navigator.tsx`, and `npm run agents` (`agents/catalog.json`).
- **Keep `src/` decoupled from `showcase/`:** do not enforce showcase parity through compile-time type coupling that
  breaks `src/` when exploring or adding toolkit options, and do not add automated checks on Markdown documentation.
  Enforce parity by auditing sibling references before finishing. When a composer or builder intentionally omits a
  toolkit option, state why in a short comment beside its option list so the omission is explicit rather than silent
  drift.

## Markdown documentation

Do not add, run, or require automated checks of the repository's Markdown documentation, including its formatting, links, contents, and consistency with code. Review documentation changes by reading them. Test executable behavior, including Markdown input or output where the product supports it.
