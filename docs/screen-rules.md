# Sigrid screen rules for agents

Start with [AGENTS.md](../AGENTS.md) and [How to apply the rules](../DESIGN.md#how-to-apply-the-rules). Use this guide for the details of the screen you are changing.
File paths in code spans start at the installed package root.

- [Choosing parts](#choosing-parts)
- [Choose the control by the need](#choose-the-control-by-the-need)
- [Feedback and overlays](#feedback-and-overlays)
- [Theme, type, icons, motion and language](#the-look-of-an-app)
- [Commands and Undo](#commands-and-undo)
- [Actions, progress and navigation](#actions-progress-and-navigation)
- [Interaction, selection and native behaviour](#interaction-philosophy-for-developers-and-coding-agents)
- [ADHD-first flows](#adhd-first-flow-principles)
- [Hierarchy and navigation](#hierarchy-and-navigation)
- [Surfaces, fields and colour](#surfaces-fields-and-colour)
- [Motion, audio and speech](#motion-audio-and-speech)
- [Icons, focus, touch and locale](#icons-focus-touch-and-locale)
- [Reading and screen height](#reading-and-screen-height)
- [Source and browser checks](checks.md)

## Choosing parts

For a stable shortcut bank choose `ActionKeys`. For a choice identified by a pair of IDs choose
`ActionMatrix`. Use `DataTable` for row selection. When a search, a target, a preview and a final action
belong together, use [ActionLauncher](patterns.md#paired-choices-and-quick-launch). A named command
that needs more context can stay in `CommandPalette` with `renderPreview` and `renderActions`.

Use [the job of each part](../AGENTS.md#choose-a-part-by-its-job) to decide how much of the
interaction the toolkit should handle. For example, use `PromptInput` in a custom message form.
When the task also includes the conversation and the reply cycle, use `Chat`.

| Need | Primitive | Component | Assembly |
|---|---|---|---|
| Identity | `Avatar` | `AvatarGroup` | `AvatarPicker` |
| Colour | `Swatches` | `ColorFan` for shade cards, `ColorPicker` for a continuous spectrum | `ColorMatch` |
| Audio | `Waveform` | `AudioPlayer` | `VoiceRecorder` |
| Messages | `Textarea` | `PromptInput` | `Chat` |
| Verification | `Input` | `ExtractionField` | `ExtractionReview` |

Choose the frame and navigation separately under **Layouts**. Run
`npm exec --no -- sigrid-catalog Avatar AvatarGroup AvatarPicker` to see the imports for the installed
version. A single optional entry can contain parts with different jobs. For example, `/code` supplies
both the `CodeBox` component and the `CodeView` assembly.

## Choose the control by the need

Name what the person decides, then start from this table. Look the part up in the installed catalogue
before using it. When two parts fit, take the simpler one that shows the current value and its alternatives.

| The person needs to | Start from | Another part fits when |
|---|---|---|
| Narrow a list, or pick tags and time slots, one or several | `ChipStrip` in one scrolling row, `wrap` to show them all | `FilterBar` when search and filters belong together, `FilterPopover` for rules with values |
| Switch between two to five short options or views | `ToggleGroup`, with `fill` across a phone | `Select` in a dense form or for a longer set, `SearchableSelect` when people search it |
| Choose an option that needs a preview or an explanation | `ChoiceCards` with a `ChoiceCard` each | `RadioGroup` when a line of text is enough |
| Set an amount in a range where nearby values are fine | `Slider valueBubble` in a form | `RulerSlider` when the scale helps, `RotaryDial` when one amount leads the screen |
| Adjust a small quantity by a few units, such as guests or glasses of water | `NumberField` with its real `max` | `ToggleGroup` when there are only two to five values |
| Enter a long exact number | `Input` with `type="number"` | `DurationField` for hours and minutes |
| Choose from an ordered set of values on a phone | `WheelPicker` | `ChipStrip` when some values are unavailable, since the wheel hides them |
| Grade a thing they tried | `Rating` | `ToggleGroup` with a word for each step when they report a feeling or agreement |
| Choose a day | `DayStrip` for the days of one week | `DateField` for any date, `DateRangeField` for a stay |
| Choose a colour | `Swatches` | `ColorPicker` for any colour |
| Start from a ready-made request | `Suggestions`, which fills the field and leaves sending to the person | `PromptTemplate` when the request has blanks to fill |
| Release money or commit to something irreversible by touch | `SlideToConfirm` or `Button hold` after the consequence is explained | `ConfirmDialog` for a decision without a gesture. Use one gate only |
| Correct an agent while it works | `AgentSteering` | `Chat` with `onSteer` when the exchange is a conversation |
| See regular practice over time | `Heatmap` for months | `Tracker` for a short run with a state for each day |

Set `ChipStrip surface="sheet"` when the chips sit on the page or a white sheet, and `"card"` on a tinted card.
On the wrong ground their fill disappears and they read as plain words. Group the questions of a form in a
`FieldGroup` or a `Card`: choosing good controls does not replace the layout.

For navigation use [Choosing how to move around](patterns.md#choosing-how-to-move-around), and for AI
documents and prompts [AI tools and document review](ai-documents.md).

`Button` is right for an action named by a verb (save, add, open), and one pressed `Button` for a single switch
in a toolbar or beside a title. A row of buttons with `aria-pressed` that stands for one choice is a
`ToggleGroup` or a `ChipStrip`. A richer control has to make the choice easier: keep `Switch` for a setting that is
on or off, and use at most one large instrument such as `RotaryDial` on a screen. Do not record an untouched
starting value as an answer: a range has no empty state, so ask with a part that can start unanswered.

## Feedback and overlays

When a brief says “add a popup”, identify what the person needs to know or do and whether they can
keep working. Start with **no interruption**. A switch already shows its state. A field error belongs
beside the field. If that is enough, stop there. Otherwise choose by purpose, duration and consequence.

| What the person needs | Pattern | Sigrid implementation |
|---|---|---|
| Recognize an icon | Tooltip | `Tooltip` on hover and focus repeats the button's accessible name. Keep essential text visible without hover. |
| See details or change a local setting | Popover | `Popover` with `PopoverTrigger` and `PopoverContent` opens beside its control on request. For filters, look up `FilterPopover` first. |
| Know an action finished and keep working | Toast | Use the existing `Toasts` region after success. Set `durationMs` and `onDismiss` for automatic dismissal. Offer [Undo](#commands-and-undo) for a reversible change. When the limit is kept outside the page, give that notice its `deadline` instead. Avoid repeating a receipt the control already gives. |
| Recover from a continuing problem | Banner | Place a `Note` near the affected work. Keep it until the cause clears and offer Retry when possible. A transient message can be missed. |
| Know that work goes on after the action (queued, sending, being checked) | Banner in progress | A `Note` with `tone="progress"` near the work: the clock, its own fill and the word «In progress». Never `tone="info"`, which reads as a remark and leaves waiting, done and stuck looking the same. Change the tone when the work ends (`success`, `warning` or `error`): the change to `success` or `error` is also told to the app's sounds. Stages of the work are a [`Steps`](patterns.md#progress-of-a-task) in its text. |
| Browse all destinations in one temporary view | [FullscreenMenu](patterns.md#full-screen-navigation) | Keep the opener in a stable place. Use rows for queue counts and tiles for short names. |
| Reach destinations from the side | Drawer | Let `AppShell` adapt its sidebar or use `Drawer` for navigation. Use `Inspector` to work alongside a list and `Dialog drawer` for a modal side task. |
| Make a short choice on a phone | Bottom sheet | Pickers such as `Select` adapt automatically. For a separate task use `Sheet` with `SheetContent side="bottom"`, a title and a visible close control. |
| Finish one task before returning | Modal | Use a titled `Dialog` for focused input. Give multi-step work its own page. |
| Decide before a sensitive or irreversible action | Confirmation dialog | Use `ConfirmDialog` once. Name the item, explain the consequence and use a specific verb such as “Delete file”. Keep Cancel safe. |

For a routine reversible change, perform it and offer Undo after success. When committing a
sensitive or irreversible operation, ask once with trusted wording. Keep the affected item, cost
and consequence in view. A hold or slide can guard an accidental gesture on an already explained
task. Avoid combining a gesture gate with a second decision on the same action. Agent access
requires an explicit permission request. The host still checks authorization.

**One state, one notice, one look per outcome.** Say a state once: a banner that repeats the title of the panel under it
is noise, and three notices in the same tone read as one. What is done, what is in progress and what failed each take
their own tone, so the outcome is clear with colour removed (the mark and the word change too). A notice drawn above a
modal `Dialog` or `Sheet` stays pressable and a press on it does not close the window.

These are choices of behaviour, independent of elevation (R4). A narrow display can change how
details open without changing what the action does. Use the [phone defaults](mobile.md) and
[navigation patterns](patterns.md#choosing-how-to-move-around). Look up actual imports in the installed catalogue.

**Review by doing.** Archive a file, undo the move and simulate a failed retry with sample data.
Check that the result appears once, focus stays with the work and the failure survives long enough to act.
For a permanent deletion, cancel first and check that nothing ran. Close each layer with its visible
control where provided, Escape or Android Back. Return focus to the opener or a logical successor if it is gone.

In [generated interfaces and agent turns](ai-documents.md#feedback-in-generated-interfaces), distinguish
an explanation, a missing answer, a request for permission and a commitment. Each has a different owner.

## The look of an app

Define the look once in [`src/look.ts`](../agents/starter/src/look.ts) and apply it in the entry file before paint.
Use the functions exported by Sigrid. Keep app-specific CSS, classes and inline styles out of the app.

| | Set with | To know |
|---|---|---|
| Themes | `THEME_PRESETS`, `extendTheme(base, overrides)`, `defineTheme(preset)`, `themeSpec`, `themePalettes`, `themePresetTone` and `applyThemePreset(root, theme)` from `@acaprino/sigrid`; pass a `ThemePreset` straight as `theme` to `applyKeptScheme` and `useSchemeCommands` (`/assemblies`) | Eleven declarative themes built exclusively from Sigrid's base-engine dials (`elevation`, `room`, `typeScale`, `textSmoothing`, `chrome`, `charts`, corners, surfaces, density, fonts, icons, sounds, motion) and curated palette seeds (`palettes`): `dreamdiver` (Dreamdiver: native desktop suite with system type), `neotokyo` (Neo-Tokyo: industrial AI/DevOps HUD), `margin` (Margin: warm paper or true black square workstation), `kinetic` (Kinetic for sports nutrition and wellness), `ashfall` (Ashfall: crisp native workspace with defined panes, 1px hairlines and system type), `meridian` (cool surfaces, OS-hinted body with one-weight Swiss Geist titles and Geist Mono figures), `brera` (boardroom report console: navy title bar, ivory paper, hinted IBM Plex Sans UI with serif titles and figures), `andante` (near-white navigation, fine neutral dividers, round checkboxes and the system font), `velina` (white sheets on warm paper, hinted IBM Plex Sans UI, Instrument Sans titles and IBM Plex Mono), [`lume`](reference.md#lume) (system type, tactile controls and grouped surfaces inspired by iOS) and [`office-pro`](reference.md#office-pro) (compact Inter text, neutral panes and Omakase icons). Zero CSS rules or core components branch on a theme name — every theme is natively reproducible through `colorPalette`, `applyTheme`, `applyDensity`, `applyFont`, `applyMotionFeel` and `AppShell`. A theme carries no frame: the frame is the app's own (`ThemeShell frame`). Any app overrides its brand colour in one `extendTheme` call, or authors its own generic theme with `defineTheme`. See [Themes](reference.md#themes) |
| Palettes & colours | `colorPalette({ id, label, color, harmony, spot, sidebar, ground })` (standalone OKLCH palette builder) or `color` / `harmony` / `spot` / `sidebar` / `ground` overrides on `extendTheme`, given via `applyKeptScheme` (entry file) and `useSchemeCommands` (inside `CommandsProvider`), both from `/assemblies` | One colour of the app's own on pure neutral gray surfaces (`#fafafa`/`#111111`) by default, or overlaid on top of any complete theme while preserving the theme’s shapes and type and the app’s frame. The OKLCH engine works out every token from the seed, in light and in dark, and holds the contrast (4.5:1 text, 3:1 non-text indicators, APCA \|Lc\| ≥ 65 on fills). Preview any candidate hex in both schemes with `npm exec --no -- sigrid-colors '#00857a'` or the showcase's **Themes & Colors** (`?view=foundations#themes-colors`) before choosing it. `tone` (`calm`, `balanced` default, `vivid`) scales vividness/lightness across accents, spot, marks, charts, terminal and `color` props via `data-tone` without changing hues. `sidebar` chooses `'tenue'` (subtle), `'piena'` (dark brand-tinted bar with a calm tinted active row) or `'scura'` (sober near-black); `ground` defaults to pure neutral grays (`'neutral'`/`null`/omitted) or accepts a `#rrggbb` surface tint. Never hand-pick shade arrays or override `--color-*` CSS variables. Keep any explicit seed, spot or ground hex in the theme definition, with `// design-check-ignore-next-line color-value: <reason>` on the line above |
| Harmony & spot | `harmony: 'monochromatic' \| 'complementary' \| 'analogous' \| 'tetradic'` and optional `spot: '#rrggbb' \| null` in the same call (or `harmony`, `sidebar`, `ground` on `applyTheme` / `applyThemePreset`) | Defaults to `'monochromatic'`. Primary controls (`primary`, `accent-mark`, `accent`, `ring`) and row selection (`selected*`) follow the palette across all four harmonies. Any hue `H` is available. The harmony assigns hues to `spot*` (`H+180°` in comp/tetradic, `H-30°` in analogous, `H` in mono) and `--color-harmony-1..4` (3:1 marks for previews and categorical charts), and writes `data-harmony`. Mono/comp charts also add shapes, dashes and patterns for WCAG 1.4.1. Omitting `spot` derives it from the harmony (`null` turns it off, `#rrggbb` sets a custom spot) |
| Light and dark | nothing more: the two calls above | The system's until the person chooses «Light theme», «Dark theme» or «System theme» in the palette; kept under `storageKey`. No app draws a switch for it |
| Corners | `look: { shape: 'round', radii: undefined }` on `extendTheme` to replace inherited radii | The base shapes are `square` (0/0/0), `sharp` (2/4/6), `soft` (4/6/10, default) and `round` (6/10/14px). Presets can supply their own radii. Keep them unless changing the shape intentionally. |
| Density | `applyDensity(root, 'compact' \| 'normal' \| 'large')` (or `density` on `extendTheme` / `applyThemePreset`) | The heights of controls and rows, and their padding; with a finger a row and a text field are at least 44px tall, and every other control is drawn at least 36px with a 44px area to press around it |
| Profiles | `PROFILES`, `profileById(id)`, `profileTone(id)`, `profileMotion(id)` and `themeProfile(theme)` from `@acaprino/sigrid`; `profile` on `extendTheme` / `applyThemePreset` | A named position of the sensory dials a theme leaves open: `calm`, `balanced` or `vivid`, each a colour tone, a motion preset and a first sound volume. «Calm» is a setting, not a look: it goes with any theme. A theme starts from the profile whose tone is its own; an app names another only for a reason of its use (long quiet work, short lively sessions). See [Profiles](reference.md#profiles) |
| Type | `applyFont(root, id, { iconStroke })` for the interface, `applyHeadingFont(root, id, weight, stretch)` for titles, `applyNumericFont(root, id, { stretch })` for numeric figures | Native-first OS-hinted `system` (`SYSTEM_FONT`: Segoe UI Variable / SF Pro / OS sans) is the Base default with `0em` tracking `<= 16px` so 96 DPI desktop GUIs render crisply with zero WOFF2 download ([Native-First GUI Craft](../DESIGN.md#native-first-gui-craft-owners-rule-of-2026-12-31)). With no `iconStroke`, every icon set keeps the stroke its author drew it with ([Icons as their set drew them](../DESIGN.md#icons-drawn-for-their-size)); a stroke chosen to match a typeface applies to every stroke icon, on the 24px grid. `applyNumericFont` separates tabular figures (`Metric`, `Count`, `ProgressRing`, numeric `TableCell`, `Text numeric`, `Chart`, `ItemRow` numeric facts/meta, `DayStrip` notes) from prose (`--font-sans`) and code (`--font-mono`). Pass `displayOnly: true` to reserve a face for `Metric`, `Count figure` and `ProgressRing`. Choose [typographic roles](reference.md#typographic-roles-and-type-scales) by purpose. Set heading level separately from visual size. The base sizes are 12, 13, 14, 16, 18, 20 and 24px (plus 30/40px for `ArticleHeader`, large `Prose` and hero figures) with 400 for body, 500 for buttons and 600 for titles. Let `Text`, `Heading` and the theme’s `typeScale` resolve actual sizes and weights. Seventeen optional OFL families (`BUNDLED_FONT_IDS`) ship in `fonts.css` (`plex` and `plex-mono` are TrueType-hinted for crisp cross-platform 96 DPI work; `instrument`, `inter`, `lexend`, `atkinson`, `nunito`, `figtree`, `archivo`, `source`, `serif`, `exo`, `chakra`, `mono`, `jakarta`, `geist` and `geist-mono` serve expressive/editorial roles); any other id of `FONTS` is drawn where the app brings its files, or falls back along its stack |
| Icons | `IconProvider pack={…} strokeWidth={…} cap={…} join={…} secondaryOpacity={…} secondaryTone={…}` from `@acaprino/sigrid` around the app root (optional: defaults to `DREAMDIVER_ICONS`; also configurable via `extendTheme(..., { iconSettings })` or `applyIconSettings`) | Apps ask `<Icon name="…" />` for a semantic meaning, never importing raw SVGs. The [15 icon packs](icons/README.md) include Dreamdiver and 14 upstream families with separate imports for supported styles and corners, the drawing a family made for each size taken by itself, plus live `IconProvider` parameters for stroke weight, caps/joins and two-tone/duotone secondary layers. Both `<Icon>` and every built-in control's chrome switch together; the build can omit packs the app never uses. **No cross-pack fallback:** every official pack maps every `ICON_NAMES` and `CHROME_GLYPH_NAMES` entry natively from its own set (exact match or closest semantic/graphic glyph from that same pack) so choosing pack X always renders X. App-root choice only; never draw a user picker for icon packs |
| Action buttons | `applyKeptActionDisplay(KEY)` before paint, `useKeptActionDisplay(KEY)` into `ActionDisplayProvider`, `ActionDisplayChoice` in settings, `useActionDisplayCommands(KEY)` for the palette (`/assemblies`), optional `look.actionDisplay` theme default (`extendTheme`), and per-button `actionDisplay` on `Button`, `CopyButton` and `ToolbarButton` | Three modes: `'icons'` (default — clear semantic icon with accessible name and `Tooltip`), `'both'` (icon beside verb) and `'labels'` (verb only). Pass `icon={<Icon name="…" />}` on `Button` wherever an action has a clear semantic glyph (e.g. `check` for Done, `close` for Remove). Destructive (`variant="destructive"`) and `hold` buttons automatically keep their verb under inherited `'icons'` mode (R3) unless explicitly overridden via `actionDisplay="icons"` on that button |
| Motion | `applyKeptMotion(KEPT)` in the entry file, `useKeptMotion(KEPT)` into `MotionProvider`, `MotionChoice` in the settings, `useMotionCommands(KEPT)` for the palette | Off until the app or the person turns it on; the person's choice, kept between visits. `MotionChoice` takes its words from `WordsProvider` (or `text`) |
| Sound | `useKeptSound(key)` into `<InteractionSound {...sound} pack={THEME.soundPack ?? undefined} />`, mounted once inside `CommandsProvider`, and `SoundSettings` in the settings | Off until the person turns it on. The sounds answer what a command or a control does (`commit`, `toggle`, `delete`, `reject`, `undo`, `detent`, `cue`): an app plays none by hand. Work that ends by itself is heard through its `Note`: `tone="progress"` to `success` is a `commit`, to `error` a `reject`; its start and a `warning` are silent. Seven procedural Web Audio packs (`pack` on `InteractionSound`/`SoundSettings`, `themeSounds(theme)`) ship in core with zero audio bytes — all interaction sounds are synthesized by Sigrid's own Web Audio engine |
| Words and locale | `WordsProvider words={WORDS_BY_LANGUAGE[language]} locale={LOCALE_BY_LANGUAGE[language]}` around the app, and `document.documentElement.lang = language` | The toolkit speaks English (`DEFAULT_WORDS`) and Italian (`ITALIAN_WORDS`) by itself: an app chooses the language and translates nothing of the toolkit. Date fields, `Schedule`, `Heatmap` and default statistical chart numbers inherit the provider's locale, and its week start. `MotionChoice` and `SoundSettings` take their words from the provider too; the other choices of the look take `text`, ready by language in `LOOK_TEXT_BY_LANGUAGE` (`/assemblies`). Pass the component's `locale` or formatter for an override. |

## Commands and Undo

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
attempt. The starter's [`App.tsx`](../agents/starter/src/App.tsx) wires up the notice and its retry action.

## Actions, progress and navigation

- **Recognize an action before touching it.** Give a card that opens a destination a title and an `href` or
  `onClick`. Leave a summary without either. Use `ItemRow plain` for information. A row with its own switch
  or button should make the scope of each action clear. Let the component supply the visual cue once.
- **Keep space inside a row's highlight (R7).** Use `ItemRow` to open an item, `NavItem` for a destination,
  `Disclosure` for details and a padded `Button` for a full-width action. Reserve `Button size="inline"` for
  actions within text or a table cell. It has no side padding. Never stretch it into an interactive row.
  Keep the label and any trailing icon inset from the highlight on both sides, even when the title wraps.
  Align the content with nearby rows using the layout parts. See [checking row states](checks.md#measure-a-state-after-an-interaction).
- **Read progress with motion off.** Use `Steps` for named stages and `ProgressRing` for a single task.
  Supply a measured value when available. Use `value={null}` when the amount is unknown. A shape, word or
  value must still distinguish waiting, work in progress, completion and failure in forced colours.
- **Keep the same place.** Give each destination a stable ID and drive all navigation forms from one
  selection. Keep the content and its draft mounted across width changes. Check the filter, visible row
  and keyboard focus when switching between sidebar, rail and drawer. Resizing must leave typing in place.
- **Choose how to paste.** Offer `'pasteFormat'` in custom `RichTextEditor` toolbars. Use `EMAIL_EDITOR_TOOLBAR`
  for a message body. Keep literal input as the default in source panes. See
  [the editor reference](reference.md) for HTML, Markdown and fixed paste policies.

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
  a deliberate gesture such as starting a timed session, use `hold` (`<Button hold holdText="Keep holding…" onAction={...}>Hold to start</Button>`, 900 ms
  pointer or Space/Enter hold with progressive fill sweep) or use `<SlideToConfirm>` (`@acaprino/sigrid/primitives`,
  1:1 thumb drag with detent and spring snap-back). To point at something new (an update behind a toolbar button, a row
  just added), give `<Attention trigger={…}>` the thing that changed: one pass of light in the theme's form, once per
  change and never in a loop, beside a `Dot`, `Count` or `Badge` that stays until the person has seen it. Use the
  component's own options for extra feedback. These include `Button pop` (radial burst + filled icon on
  `aria-pressed="true"`), `Button disabled disabledReason="..."`
  (anchored info tooltip + `reject` feedback explaining why it is unavailable),
  `Button glass={true | 'light' | 'dark' | 'clear' | 'blur' | 'frosted'}`
  (translucent frosted control over photos/media with opaque fallbacks), `CopyButton confirmFill`, `Switch bouncy` (elastic
  spring in `Rich` when `effects.bounce` is on), `PinInput` (segmented OTP/PIN with `FormField errorKey` shake recoil),
  `SpeedDial` (`+` → `×` fanned 2–5 quick actions), and `origin` on `Dialog`/`DialogContent`/`SheetContent`/`NavPages`
  for FLIP container-transform expansion from the trigger element. `CommandsProvider` emits typed lifecycle events (`start`,
  `commit`, `reject`, `undo`, `cue`, `detent`) with the true `source` (`keyboard`, `palette`, `pointer`, `program`) and
  an auto-derived `tone`, and blocks duplicate triggers while an async action is busy. `FormField` error changes,
  `PinInput` recoil, `Slider` step/boundary moves, `NumberField` steps, `SlideToConfirm` and `SwipeDeck` threshold crossings emit
  `reject`/`detent`/`commit` automatically, and so does a `Note` that leaves `tone="progress"` for `success` (`commit`)
  or `error` (`reject`): the end of work that goes on by itself sounds like the end of a command.
- **Undo (R12)**. Attach `undo: { label, run }` to `useCommand` or `Button onAction` for reversible actions. At the app
  or shell root, connect `useInteractionUndo` to `Toasts` with `onOffer`, `onConsumed` and `onFailed`. The hook keeps
  up to ten entries, leaves refused reversals available and binds `Z` outside text fields and `ownKeysIn`.
  When a server or a backend honours the Undo only until a fixed moment, give the notice that moment as
  `ToastItem.deadline` (milliseconds, as `Date.now()`), with `onDismiss`. The column's `durationMs` waits while the
  pointer or focus is on the column and then starts over, so its seconds would outlast the real limit. A `deadline`
  counts down to the limit itself, neither waits nor starts over, and removes the notice when it comes. Use it only
  for a limit the page does not own: a time the app chooses stays `durationMs`, which a person can hold.
  When one action touches several things, say it in one notice with one Undo («Archived: 7 messages») and give their
  names as `ToastItem.details`. The notice lists them while the mouse rests on it, or from its arrow: five show and the
  others scroll. Give a line its own `undo` when one thing can be taken back alone: the notice's Undo still takes them
  all back. Do not raise one notice for each thing.
- **Distant cues over prop drilling (`<Count cue>` and `useInteractionCue`)**: link an action to a distant counter or
  section by naming a `cue` on `useCommand` or `Button onAction` (or calling `useInteraction().cue(name)`), and pass
  `cue="archive"` directly to `<Count>` (or subscribe with `useInteractionCue(name, …)`). Repeated cues within
  `CUE_COOLDOWN_MS` (160 ms) coalesce into one calm reaction, and stay still under reduced motion.
- **One hook for shell, audio and native feedback (`useInteractionEvents`, `InteractionSound`)**: mount
  `<InteractionSound {...sound} />` (or `useInteractionSound`) once at the root for opt-in Web Audio feedback.
  Keep the choice with `useKeptSound(storageKey)` and pass it to `SoundSettings` from `@acaprino/sigrid/assemblies`
  in Look settings. People can preview the built-in library, set the volume and choose a sound or silence for each event.
  For custom or native feedback, subscribe via `useInteractionEvents` from `@acaprino/sigrid` or
  `useInteractionFeedback` from `@acaprino/sigrid/tauri` (which sends only serializable fields and loads nothing of
  Tauri in a browser). Never invent parallel custom event buses or cross-component `useEffect` chains.
- **Typed command and cue ids (`SigridCommands`, `SigridCues`) & `sigrid-check`**: an app can augment
  `declare module '@acaprino/sigrid' { interface SigridCommands { 'item.archive': true } interface SigridCues { 'archive-count': true } }`
  so `useCommand`, `<Button command cue />`, `<Count cue />`, `KeyHints`, `useInteractionCue` and `useInteraction().cue`
  autocomplete and fail typecheck on typos (falling back to `string` when not augmented). `sigrid-check` also enables
  `command-with-onclick` by default to catch `<Button>` elements that pair `command` or `onAction` with a parallel
  `onClick` handler.
- **At most one solid primary action per region (R3)**: every solid `Button`, `ToolbarButton` (`variant="default"`) and `FocusCard` primary action is counted in
  its region (the screen's `AppShell`, a `Dialog`, a `Sheet`, a `Popover`, `CommandPalette`, `FilterPopover`, a notice; `data-primary-region` marks one of the
  app's own). Menus (`DropdownMenu`, `Menubar`) stay flat and neutral with zero solid buttons allowed (`tone: 'delete'` marks destructive commands in red). A region that breaks R3 says so once in the console, with the names of the buttons, and
  `window.__sigridPrimaryActions.conflicts()` gives the same to a test. Nothing is counted in production. Fix it by
  making all but one `outline` or `ghost` (the central action of `BottomTabs` has `emphasis: 'quiet'`); never silence it with `data-primary-free`, which is for a gallery of buttons.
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
  the finger 1:1 and can settle on a spring when motion is enabled. Tapping the active tab of `BottomTabs`,
  `ToolbarTabs` or `PillBar` calls `onReselect` if supplied and scrolls the view back to the top by default.
  A list that refreshes on a pull is a `ScrollArea onRefresh`; a list in groups settles on the start of a group when
  the finger lets go near it (`ItemGroup settle`); the frame fades its content before a `PillBar` in `bottomBar`.
  Write none of the three in the app.
  Text fields step up to 16px (`pointer-coarse:text-base`)
  on touch so iOS WKWebView never zooms; full-screen and desktop shells lock document overscroll while keeping
  `overscroll-held` on inner panes. A pane keeps the wheel only while it has more than it shows: a short list, tree,
  table or pane in a page that scrolls lets the wheel go on to the page. Only overlays keep `overscroll-contain`.
- **Text selection and truncation** follow [Reading and copying text](reference.md#reading-and-copying-text)
  across web and native hosts. Keep content copyable and protect the window drag region.
  Check shortened values with touch and keyboard. Leave selection CSS to the toolkit.
- **Inspectable by agents and tests (`window.__sigridInteractions`)**: while mounted, the bridge retains the last fifty
  events (`events()`) and unresolved command/cue bindings (`orphans()`), so Playwright and coding agents can assert
  keyboard → command → undo/cue chains directly.

### ADHD-first flow principles

Apply these five flow rules alongside R1 to R15 on every screen you design or change (see the showcase's **ADHD in practice** chapter):

1. **Zero-loss continuity & instant resume**: auto-save drafts instead of showing blocking "Discard changes?" modals or `window.confirm()`; leave a visible return anchor after interruptions; keep prior choices visible in multi-step flows and carry the identifying reference across views.
2. **Capture-first start, ≤5 choices, anticipatory previews & single-step walkthroughs**: let a person save with one field and refine later; cap visible primary options per group (`ToggleGroup`, `BottomTabs`, `ToolbarTabs`, quick choices, and open `Inspector`/settings controls per R13) to 5; never end an empty state or flow at a dead end (name one clear next action). **Anticipatory preview**: when an option changes appearance or behaviour (colour harmonies, themes, shapes, density, modes), show a compact live preview *inside* each option before clicking (e.g., actual colour combo dots on harmony choices) — never force users to click blindly through abstract labels to find out what a choice does. For tutorials, onboarding, and interactive illustrations, present **one concept and one interactive stage per single viewport** (never two demos side by side, walls of theory cards, open code blocks, or a "Show all" dump): put progress + quick step jump at the top, code/details inside closed `Disclosure` folds, and fixed `Previous` / `Next` navigation at the foot (`docs/patterns.md`, «Single-step guided flows»).
3. **Unified sensory profile & clean completion**: coordinate colour `tone`, `MotionChoice` and `SoundSettings` without hand-played sounds; make completing a task feel distinct from an ordinary save; coalesce rapid `<Count cue>` bursts calmly Motion follows its own ten rules ([ADHD-first motion](motion.md#adhd-first-motion)): it answers a decision, nothing moves by itself, and a person can hold still what they did not start (loops, pointer effects, signals from elsewhere) with one switch each.
4. **Concrete time & non-trapping waits**: lead with human time anchors ("in 20 min", "tomorrow 9:00") before raw timestamps; skip loading spinners under 300 ms; run long jobs in the background with progress rather than locking the screen.
5. **Shame-free flows & focus shield**: never paint overdue counts or backlogs in destructive red (`tone="danger"` / `variant="destructive"` is reserved for destructive actions and real failures); validate fields only after a user gesture (blur/submit); silence non-urgent pings during focus states.

## The rules that are broken most often

Use these rules together with [DESIGN.md](../DESIGN.md). Theme-specific measures come from the preset.

### Hierarchy and navigation

- Use at most one solid primary button per region. A read-only region can have none. Choose `variant="destructive"` for deletion and label it with a specific verb. Other actions use `outline` or
  `ghost` (R3). Reserve `Button variant="link"` (permanent underline) strictly for inline links inside prose sentences;
  standalone navigation links below cards or sections use `Button variant="ghost" edge="start"`.
- A small control never takes a row of its own under a row that has room at its end (owner's rule of 2026-12-21).
  The button that shrinks the `Sidebar` is at the end of the `SidebarAccount` row in the foot (the sidebar places it:
  do not add one), or in the header's row with `toggle="head"`; in a native window the frame's top row holds it
  (`AppShell top="unified"`). It is alone at the foot only when `footer` is empty.
- Keep the Home and `Sidebar` quiet and non-duplicative: never repeat sidebar destinations as clusters of pill buttons
  inside Overview cards (make each whole entry `Card` a single link with `href`/`onClick`), never duplicate toolbar
  inspectors inside page content, and place `<Count>` badges on sidebar rows **only for actionable queues** (unread,
  inbox, due) — never for static catalog/section totals (R5). Keep every `Inspector` and settings panel to 4–5
  essential choices upfront and fold secondary controls into closed `Disclosure` sections (R13).
  Opt in per group to a short summary of the saved choice. Only show secondary details inline where the
  choice limit still holds. Follow [Summaries and secondary actions](patterns.md#summaries-and-secondary-actions)
  for responsive details, field errors and optional commands.
  [Theme defaults](reference.md#row-actions-and-summaries) affect presentation only. Keep an essential
  row command visible with `contextualActions={false}` across every theme.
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
- The screen comes before its data (R15, `docs/patterns.md`, «The screen before its data»). Hold the places in
  `Places`, which keeps each one as it was left and prepares the others before their first visit; import every
  screen, never `React.lazy`; draw the head, the toolbar and the regions of a screen at once and put a `Loading` of
  still `Skeleton` shapes only where a value has not arrived; keep the old values in sight while they refresh. A
  screen that answers a pending load with `null` or a spinner, a frame left empty after a tap and a place built again
  from nothing when it comes back are the defects. `sigrid-check` reports the first (`screen-first`) and `sigrid-look`
  measures the change of place (`place-*`).
- Align every group title, section heading, navigation column header/brand (`SidebarRow`, `ToolbarBrand`,
  `WorkspaceSwitcher`) and list search magnifier at **0px** with the inline-start edge of the row content below it
  (the column of leading icons or check/radio marks when rows carry them, or the labels' start when iconless) — never
  with the outer edge of a hover or selection highlight pill (`docs/design-laws.md`, «What the eye corrects»). This
  holds across sidebars (`Sidebar`, `SidebarGroup`), drawers (`Drawer`), trees (`Tree search`), menus
  (`DropdownMenuLabel`, `DropdownMenuHeader`), pickers (`Select`, `EmojiPicker`), `CommandPalette`, `ItemGroup`, and
  `FieldGroup` (except where a leading collapse toggle in `Sidebar toggle="head-start"` or `AppShell top="unified"`
  holds inline-start over the rail's icon center under R14). When a heading has no icon of its own, omit the icon slot
  so the title starts directly on the row content's edge; in open page columns, bleed interactive hover fills outward
  (`ItemList flush`, `Button edge="start"`, `Select edge="start"`, `Disclosure`, clickable `SettingRow`) to keep one
  vertical axis. Over visible bordered card grids (`Section` over `Card`s, `Select` with `renderPreview`), align the
  heading to the card edge. Checked automatically by `auditPage` (`group-align`).
- A list scanned many times a day is ordered by taking away and lining up, never by styling: every row the same
  height (a title of one line, one line under it), that line in fixed columns (`ItemRow ledger`: when, where with
  its dot, one mark), two answers and one optional mark with the rest in the row's page, titles at one quiet weight
  with colour only for «today», each group an `ItemGroup variant="raised"` (one card, hairlines between its rows;
  `variant="quiet"` inside a card or a sheet; never a card for each row),
  the group's heading kept in sight while it scrolls (`ItemGroup sticky`, and `settle` so a finger's scroll rests on
  a whole heading), and a head with its filters that neither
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

### Surfaces, fields and colour

- The accent is for the primary action, add actions, the current selection, what is on (checkbox, radio, switch,
  slider), the icons of the main views, progress and focus. Everything else stays neutral (R2).
- A theme has a second colour, the spot, for what asks for attention now and is neither the action nor a status (today,
  unread, what is due, what is running, what is new): `Badge tone="spot"`, `Dot tone="spot"`, `Text tone="spot"`. The engine works
  it out from the active colour-wheel `harmony` (`H` in `monochromatic`, `H + 180°` in `complementary` and `tetradic`, `H − 30°` in `analogous`)
  or uses a custom `#rrggbb` or `null`. It holds contrast at `4.5:1` / APCA 65 on fills and `3:1` on `--color-spot-mark`.
  Keep the spot for attention cues. Primary controls (`primary`, `accent-mark`, `accent`, `ring`) and row selection (`selected*`) follow
  the chosen palette across all four harmonies. The toolkit draws the spot mark by itself where a thing asks for attention: the dot of a row not
  read yet, a fact that says «today» (`ItemFact tone="accent"`), the mark of today in `Calendar`, `DayStrip` and `Schedule`. To see the colours
  that go with a colour before choosing: `npm exec --no -- sigrid-colors '#00857a'` (all four harmonies and every token as the
  engine draws it in light and in dark), or `--base '#e8f0ff'` for the accents that go with a page colour.
- Fields and outline buttons use their own boundaries. Let the theme supply the edge of a raised surface
  (shadow, hairline or a combined finish such as Kinetic’s top hairline and drop). Keep the `1px solid CanvasText`
  fallback in `forced-colors`. Never add a second edge or invert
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
  engine through the tokens. A colour the user gave to a thing (a project, a label) is an 8px dot, never a fill (R10). The one diagram exception is a `GraphCanvas` with `colored`, where the colour says the kind of a thing (see [A diagram read at a glance](patterns.md#a-diagram-read-at-a-glance)). A colour the app
  itself gives to a part goes through that part's `color` prop (the owner's rule of 2026-12-02; `Button`,
  `Badge`, `Checkbox`, `Switch`, `RadioGroup`, `Slider`, `Progress`, `ProgressRing`, `ProgressSegments`, `LevelMeter`,
  `Waveform`, `AudioPlayer`, `Dictation`, `Sparkline` and `Steps` take it), never through a class or a style.
- Space between elements is one scale: 4, 8, 12, 16, 24, 32px (`Column`, `Cluster`, `Split`, `Grid` and `Section`
  `gap`, `xs` to `2xl`). Keep three levels on a screen (inside a group, between siblings, between sections), the room
  between two groups at least twice the room inside one, and more room above a large title than under it. The padding
  of a control and the gap between its glyph and its words are the density's, not the app's (R7,
  [design laws](design-laws.md#what-the-eye-corrects)).
- On the base scale, radii default to `soft` 4/6/10px through the tokens (a theme may choose `square` 0/0/0, `sharp` 2/4/6 or `round` 6/10/14); a 4px spacing grid; interface text sizes 12, 13, 14, 16, 18, 20 and 24px; weights
  400, 500 and 600; icons 16 or 14px (R7).
- Use the toolkit's `tint="glass"`, `tint="blur"` or `tint="frosted"` on a surface that sits above changing content.
  Give the effect to one layer. Keep `Button glass` over photos or media. These effects fall back to opaque surfaces
  with reduced transparency or forced colours. `Thumbnail` owns its image preview blur. Avoid decorative gradients,
  emoji and decorative icons on controls. Window glass comes from the theme's `material` (`'glass'` by default,
  `'solid'` to opt out).

### Motion, audio and speech

- **Show one change clearly.** Use the component's built-in response to a gesture, a new selection, a view change
  or incoming data. Keep actions available and the result readable if the person interrupts the transition.
  For a separate effect use [Sigrid's Motion Primitives](motion.md) from `@acaprino/sigrid/motion`.
  Leave timing, springs and cancellation to Sigrid. Avoid app-level animation timers and CSS keyframes.
- **Keep the gesture usable with motion off.** For [direct manipulation](patterns.md#direct-manipulation),
  test the same task by pointer and keyboard. Cancel a preview and repeat the action. The selected rows,
  formatted value or current result must be clear without waiting for a transition.
- **Respect the person's settings.** Motion starts off. Pass the saved choice to `MotionProvider` and offer
  `MotionChoice`. Let components inherit that choice. Use a supported `animated={false}` to keep one part still.
  Rich enables bounce and stagger by default. Calm shortens transitions and disables both by default. Minimal
  limits registered movements to essential press, state, waiting and hold feedback. The system's
  `prefers-reduced-motion` takes priority over every preset. Check focus, selection and status with motion off.
- **Keep the task at rest between changes.** `Skeleton` holds space without moving. A `Button morph` spinner can
  run while its action is busy. Keep repeating effects in optional media or background treatments away from
  controls and reading text. For an update, use one pass of `Attention` and leave a persistent mark.
- Sound and speech are the toolkit's parts, never a player or a recorder of the app's own (`/assemblies`): a recording
  is an `AudioPlayer` (a card of its own, or `plain` inside a `Card` or a message), what was said is a `Transcript`
  (the app gives it a height; the player's `onTimeChange` is its `time`, and its `onSeek` calls the player's `seek`),
  and words spoken instead of typed are a `Dictation`. `Dictation` listens to nothing itself: spread `useDictation()`
  into it for the browser's microphone and speech recognition, or pass `listening`, `levels`, `text` and `interim`
  from the app's own transcription where the browser has none (`supported.speech` is false in many embedded
  windows). The card's button is `outline`, and solid (`primary`) only where dictating is the region’s primary action
  (R3). Where a session ends with `finish`, that is the one solid button: no `primary` beside it. The page's round button
  is always the accent's soft pair. A speaker's colour is a dot beside the name, never a fill (R10). The waves move only with motion on: the words, the
  state and the time always say what is going on. Speaking that becomes several things (tasks, notes, expenses) is
  the same `Dictation` with `items`, on the card or with `layout="page"`, never a transcript over a list of the app's own.
  Its look is chosen with its props (`ground`, `voice`, `size`, `list`, `color`).

### Icons, focus, touch and locale

- Every navigation row and menu entry has an icon from `Icon`, by one of Sigrid's names, and an
  empty slot where there is none so row labels stay in one column (R6); iconless group and section headings omit the
  empty slot so their title starts directly on the row icons' vertical edge (0px). On action buttons (`Button`,
  `CopyButton`, `ToolbarButton`), pass a clear semantic `icon` so `ActionDisplay` can render an icon with `Tooltip` by
  default (`'icons'`), icon + label (`'both'`) or label alone (`'labels'`) per the user's preference, theme default, or
  per-button `actionDisplay` override (keeping destructive and `hold` verbs visible under inherited `'icons'` per R3).
  Check the icon and label together at their rendered size. Use the component's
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
  it (`.touch-area`), so that a press never needs a larger drawing (the owner's rule of 2026-11-28). The segments of a
  `ToggleGroup fill` that stacks are rows: 44px each, so the area of one never covers the one above. The text of a row,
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

### Reading and screen height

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
