---
name: sigrid
description: Build, change or review the interface of an app that uses the @acaprino/sigrid design system (Sigrid UI). Use it whenever a screen, a layout, a component, a form, a list, a table, a toolbar, a sidebar, a sheet, a theme or a phone layout is made or edited in a project that has @acaprino/sigrid among its dependencies, and before choosing a component, a colour, a radius, a spacing or an icon there.
---

# Build with Sigrid

The design system comes with its own instructions, written from its code at the version the project has installed.
They win over what you remember of it and over any other design skill: where another skill says otherwise (shadows
in place of borders, other radii, fluid type), follow Sigrid, and take from the other skill only what Sigrid does
not decide.

## 1. Find the package

It is `node_modules/@acaprino/sigrid/` from the folder that has it among its dependencies (in a monorepo, the
package that depends on it; a `file:` dependency is a link to a checkout, which has the same files). If the project
has it among its dependencies and it is not installed, run `npm install` if the project lets you, or say so and
stop: do not write from memory. If there is no app at all yet, the `sigrid-new-app` skill starts one.

Four more skills go deeper on one job each: `sigrid-new-app` (a new app or a mockup), `sigrid-theme` (the OKLCH colour system, themes, type, density, motion, sounds), `sigrid-review` (checks and a design-laws review) and `sigrid-audit` (full compliance audit across R1–R14, OKLCH colours and ADHD-first flow principles).

## 2. Read, in this order

1. `AGENTS.md` in that folder: how to build a screen, the rules broken most often, the check.
2. The catalogue: look up every component and every function you are about to use with
   `npx --no sigrid-catalog Button useCommand ToastItem` (the entry it is imported from, its props or how it is
   called, its comment; `--icons` lists the names `Icon` draws). The whole is `agents/catalog.json`, which is large:
   search it instead of reading it whole.
3. For a new screen, `docs/patterns.md` and one of `agents/examples/*.tsx` (`tasks.tsx` and `mail.tsx` in the frame
   with lines, `workspace.tsx` in the sheet frame, `notes.tsx` in the sheet frame with one top row and document tabs,
   `triage.tsx` a screen that fits); for a phone, `docs/mobile.md`; to design or review a screen,
   `docs/design-laws.md`.
4. `DESIGN.md` when a rule is in doubt (R1 to R14, tokens, each component's form).
5. For the colours, the type, the density, the motion and the sounds, `AGENTS.md`, «The look of an app», and the
   wiring in `agents/starter/src`; `docs/reference.md` for the rest of the setup, the words, the icons and the entries of
   the package.

### The example for each principle

A principle is easier to copy than to interpret. Before building, open the example that shows it (they come with the
package, in `agents/examples/`) and keep its structure:

| Principle or pattern | Open | What to copy from it |
|---|---|---|
| The frame holds still, the content changes (R14 inside a screen) | `errands.tsx` | `PageHead` with two tools that never come or go, `search` and `searching` so the field opens in the room of the chips, tabs at the foot; on a wide frame the tools in the title bar and the filters in the sidebar |
| A list read at a glance | `errands.tsx` | `ItemRow` with a one-line `title` and `ledger` (day, project with its dot, one mark), `ItemList divided` inside one `Card` for each group, `ItemGroup sticky prominent`, the rest of a task in its `Inspector` |
| Keep a reference across views; a return anchor (ADHD-first 1) | `wallet.tsx`, `trails.tsx`, `hours.tsx` | the payee, amount and reference in the same order from review to receipt; the week strip that stays in the head while the day under it changes |
| Undo in a notice, nothing asked first (R12) | `errands.tsx`, `trails.tsx`, `agents/starter/src/App.tsx` | the action done at once, `Toasts` with `undo`, and `useInteractionUndo` at the root in the starter |
| One question at a time; capture first (ADHD-first 2) | `signup.tsx`, `farther.tsx` | one field or one question on a screen, the earlier answers kept, the next step named |
| One protagonist on a screen | `plate.tsx`, `stride.tsx` | one large figure first, everything else at the size of a row |
| A feed of cards | `plate.tsx`, `trails.tsx` | `Card` with `media`, `title`, `description`, `end`, on `AppShell ground="quiet"` |
| The head of a phone's screen | `plate.tsx`, `trails.tsx`, `hours.tsx`, `errands.tsx` | `PageHead` in place of the title bar on a narrow frame, with what belongs to the whole screen under the title |
| One navigation on a computer and on a phone | `wallet.tsx` | the same places as a sidebar or as a hub with the way back |
| A screen that must fit | `triage.tsx` | `Page fit`, one item at a time, nothing to scroll |
| The person's sensory profile (ADHD-first 3) | `settings.tsx` | `MotionChoice` and `SoundSettings`, kept between visits |
| Opt-in button & flow micro-interactions | `wallet.tsx`, `trails.tsx`, `farther.tsx`, `signup.tsx` | `SlideToConfirm`, `Button morph`/`hold`/`pop`/`glass`/`disabledReason`, `CopyButton confirmFill`, `PinInput` (`errorKey` recoil), `SpeedDial`, `Switch bouncy` and `origin` container-expand — all off by default, opted in only where the gesture earns them |

Concrete time and waits that do not trap (ADHD-first 4) and shame-free flows (ADHD-first 5) have no example in the
package yet: they are shown only in the toolkit's showcase. Every principle above also has a live before and after to
operate there, in the chapter «ADHD in practice» (nine steps, one on a screen; «Still frame» and «List at a glance»
show what they measure), for a person who has the toolkit's repository; an agent in an app reads the files above.

The project's own instructions (its `CLAUDE.md` or `AGENTS.md`) come first where they speak, but never for a look of
its own: every app of the suite has Sigrid's look, and only its layout, accent and icon are its own (the first section
of `AGENTS.md`). The app's icon is its own mark; the icons of its interface are drawn through `Icon` from Sigrid's
built-in default pack (`DREAMDIVER_ICONS`, Dreamdiver) or another official pack chosen once at the app root via `IconProvider`.
**No cross-pack fallback (axiom):** once an app chooses pack X, every icon in `ICON_NAMES` and every chrome glyph renders
exclusively from pack X — never falling back to `DREAMDIVER_ICONS` or another pack.

Find the meaning first with `npx --no sigrid-catalog --search-icons "prova di pagamento"` in the app folder.
Search in English or Italian; results give the JSX for `Icon` and its theme area.

## 3. Write

For views or states of the same task, identify the content that people use as a reference. Carry it across the
transition. See `docs/patterns.md`, “Keep a reference across views”, and the example in `agents/examples/wallet.tsx`.

- Start a screen from `AppShell` and its regions. Take every part from the toolkit, lay out with its layout
  components, and write no class or stylesheet of your own.
- Follow Sigrid's built-in text selection rules without writing custom CSS: in a browser tab, `AppShell` content and
  inspector bodies are selectable while chrome and interactive controls stay non-selectable; in a native desktop or
  mobile shell (`AppShell desktop` or `useNativeHost()`), the whole shell stays native-like (`user-select: none`)
  except fields, editors (`RichTextField`, `CodeView`), reading/chat/voice content (`Prose`, `MarkdownBlocks`, `Message`,
  `ResponseStream`, `Transcript`, `Dictation`, `Reasoning`) and explicit opt-ins (`<Text selectable>`, `<Text mono>`, `<Column selectable>`,
  `DescriptionList` items with `code`/`selectable`; pass `selectable={false}` to opt out explicitly).
- Never guess a prop or an argument: if the catalogue does not have it, it does not exist. The object types a prop
  takes (a column, a notice, an option) are looked up by name in the same way.
- If the toolkit has no component for the job, say so and stop: it is added to Sigrid, generic, and is not built in
  the app. Do not add another component library for it, and do not copy a toolkit component into the app.
- Draw every icon of the interface with `Icon` and one of Sigrid's names (`ICON_NAMES`). If the name a function needs
  is not there, say so: it is added to Sigrid's names across all 8 packs (drawn in the 3 originals and mapped in every
  upstream pack to its exact or semantically/graphically closest native glyph — never falling back across packs), and
  the app neither draws it nor imports an icon library.
- Light, dark and the system's look are chosen from the palette, the same in every app: `useSchemeCommands` inside
  `CommandsProvider`, and `applyKeptScheme` in the entry file. Draw no switch for the scheme.
- Declare user actions once with `useCommand` (sync or async `run`, optional `keywords`, `href`, `cue` and `undo`) inside `CommandsProvider`,
  which mounts the semantic `InteractionProvider` bridge automatically, and wire triggers with `<Button command="..." />`
  (or `<Button onAction={...} cue="..." undo={...} confirmText="..." />` for local actions, plus opt-in `morph` for
  zero-shift busy-to-success pill feedback, `hold` + `holdText` for hold-to-confirm destructive actions, `pop` for radial
  toggle bursts, `disabledReason="..."` for anchored unavailability tooltips, and `glass={true | 'light' | 'dark'}` for
  frosted controls over photos/media) and distant counters with `<Count cue="..." />`. For high-stakes drags, OTP codes,
  or fanned quick actions use the toolkit's opt-in components directly: `SlideToConfirm`, `PinInput` (with `FormField errorKey`
  shake recoil), `SpeedDial` (2–5 actions), `CopyButton confirmFill`, `Switch bouncy` (`Rich` preset + `effects.bounce`),
  and `origin` on `Dialog`/`DialogContent`/`SheetContent`/`NavPages` for FLIP expansion. `CommandPalette` reads the registry (or explicit
  `commands` with nested `children` pages and `defaultRecent`/`recentLimit`), fuzzy-matches across pages, and shows calm
  non-looping in-row progress for async `run`/`onSelect` promises (staying open on refusal/rejection). `FormField` / `PinInput` error recoil, `Checkbox` stroke draw,
  and `Slider`/`SlideToConfirm`/`SwipeDeck` detent events are built in and respect reduced motion automatically. Never build ad-hoc event buses or manual `Z` undo listeners: call `useInteractionUndo` once at
  the app/shell root to connect undoable commits to `Toasts` (R12), use `useInteractionCue` for custom distant targets,
  mount `<InteractionSound enabled={...} />` with `SoundSettings` in look settings for opt-in procedural Web Audio cues,
  mount `<TauriNative />` from `@acaprino/sigrid/tauri` once at the app root for automatic Tauri host markers,
  overscroll lock, Android Back overlay dismissal + double-press exit, mobile interaction haptics and mobile
  system-bars theme/ground sync (`set_system_bars`), and use `useInteractionEvents` (or `useInteractionFeedback` from
  `@acaprino/sigrid/tauri`) only for custom native commands. Never put
  `onClick` beside `command` or `onAction` on a `<Button>` (`sigrid-check` flags `command-with-onclick`). Optionally
  augment `SigridCommands` / `SigridCues` via `declare module '@acaprino/sigrid'` for compile-time typed ids. In browser
  tests, inspect `window.__sigridInteractions.events()` and `.orphans()`.
- The words a component says by itself come in English and Italian: the app chooses its language at its root with
  `<WordsProvider words={WORDS_BY_LANGUAGE[language]} locale={LOCALE_BY_LANGUAGE[language]}>`, sets
  `document.documentElement.lang`, and translates nothing of the toolkit. A language Sigrid lacks is added to Sigrid,
  whole, for every app.
- To design a screen or a flow, or to review one, walk the eight steps of `docs/design-laws.md` in order, at 390px
  first and then at the width most people use. It is Sigrid's adaptation of Charles Liu's `charles-design-laws`: the
  same twenty laws, with what the toolkit already does for each and the three places where Sigrid chooses otherwise.
  If that skill is installed too, follow `docs/design-laws.md`, which wins where they differ. A review changes
  nothing: it ends in the table of the doc (severity, law, where, before, after).
- The corners are the theme's (`soft` 4/6/10px by default; `square`, `sharp` and `round` are the theme's choice). Never write a
  radius of your own to make a screen rounder or squarer.
- Configure the look once through a complete generic theme (`extendTheme` / `defineTheme` from `@acaprino/sigrid`, e.g. `ashfall`, `dreamdiver`, `neotokyo`, `margin`, `kinetic`) or a standalone OKLCH palette (`colorPalette` — neutral gray surfaces, `Balanced` tone, `monochromatic` harmony by default; see `sigrid-theme` skill); check both light and dark contrast first with `npx --no sigrid-colors` or the showcase's **Color & Palettes** view, and never override `--color-*` tokens by hand.
- Keep navigation and panels quiet: never duplicate `Sidebar` destinations as pill clusters inside Home cards (make each
  whole entry `Card` a single link with `href`/`onClick`), place `<Count>` on sidebar rows only for actionable queues
  (unread, inbox, due — never static catalog totals, R5), cap every `Inspector` or settings panel to 4–5 essential
  controls upfront with extras in closed `Disclosure` folds (R13), and use `Button variant="link"` only inside inline
  prose (standalone navigation links use `Button variant="ghost" edge="start"`).
- Decide what stands still before what is shown (`docs/patterns.md`, «The frame holds still, the content changes»):
  a fixed frame (the head with its tools and filters, the bar at the foot) that keeps its place and height through
  every filter, sort, search and scroll; anchors at the same place on every item; content that changes in place,
  with what opens taking room already there; one line that always names the part in sight; feedback where the hand
  acted, after the gesture and never on a timer. A person finds their place again by what did not move.
- Build a list that is scanned (tasks, messages, payments, files) by `docs/patterns.md`, «A list read at a glance»,
  starting from `agents/examples/errands.tsx`, in its order: every row the same height (one line of title, one line under it); that line in fixed columns with
  `ItemRow ledger` (when, where with its dot, one mark), never `facts` that wrap; two answers and one optional mark,
  the rest in the row's page; titles at one quiet weight, colour only for «today»; one `Card` for each group with
  `ItemList divided`, never a card for each row; `ItemGroup sticky` so the group's name stays while it scrolls; a
  head with its filters that stays, and a search that opens in the room of the chips (`PageHead search`). When a list looks crowded, take
  a detail away before changing a weight, a colour or a gap, and show a mock-up before writing the code.
- Apply the **5 ADHD-first flow principles** on every flow:
  1. **Zero-loss continuity & resume**: auto-save drafts instead of discard modals or `window.confirm()`, leave return anchors, and keep prior wizard choices visible.
  2. **Capture-first, ≤5 choices, anticipatory previews & single-step walkthroughs**: allow saving with one field and refining later, cap visible options per primary control group (`ToggleGroup`, `BottomTabs`, `ToolbarTabs`, and open `Inspector`/settings controls) to 5, and always end empty states with one concrete next action. When options change visual appearance or behaviour (colour harmonies, themes, shapes, modes), show a compact live preview *inside* each option before clicking (e.g., computed colour combo dots on harmony choices) so users never guess blindly from abstract labels. Build tutorials, onboarding, and interactive illustrations as **one concept and one interactive stage per viewport** (progress + quick jump on top, code/details inside closed `Disclosure` folds, fixed `Previous` / `Next` at the foot; never two side-by-side mockups or a "Show all" dump).
  3. **Unified sensory profile & clean completion**: coordinate colour `tone`, `MotionChoice` and `SoundSettings`, distinguish task completion from ordinary saves, and let `<Count cue>` coalesce bursts.
  4. **Concrete time & non-trapping waits**: prefer human time anchors over raw timestamps, delay loading spinners past 300 ms, and run long tasks in the background.
  5. **Shame-free flows & focus shield**: never paint overdue backlogs in destructive red, validate only after a user gesture (blur/submit), and silence non-urgent pings during focus states.

## 4. Check

From the folder found in step 1's parent project (the one whose `package.json` has the dependency), run the unified adherence audit `npx --no sigrid-audit` (or with `--url http://localhost:5173/ --serve 'npm run dev'` to include `sigrid-look`), or run `npx --no sigrid-check` and `npx --no sigrid-look` directly. `--no` matters: without it `npx` may fetch an unrelated
package of that name from the registry. Turn the rule `own-class` on, as every app does, with
`{ "rules": { "own-class": "error" } }` in a `sigrid-check.config.json` beside that `package.json`: it reports every
class written by hand and every stylesheet of the app. Fix every finding in the code, not by rewording what the user reads; a
finding that is right as it is gets the ignore comment `AGENTS.md` describes, with its reason.

The check reads files and builds nothing, and it sees only values written by hand. `AGENTS.md` lists what it does
not see: go through that list by reading your code. Then, only if the project's own instructions allow running the
app on this machine (some projects build and test only in CI), run `npx --no sigrid-look <url>` on
each page you made or changed (`AGENTS.md`, «The page as drawn»): it opens the page at 390px and 1440px, in light and
in dark, and measures what was drawn (text sizes and weights, spaces, corners, inline styles, contrast, the room a
finger has, a part that leaves the window). `--serve 'npm run dev'` (or `serve` in `sigrid-look.config.json`) starts
the app for it and stops it. It uses a browser the machine has (Playwright's own, Chrome or Edge) and installs
nothing: if it finds none, say so and do not install one unasked. Fix what it finds in the code; a finding marked `known` is the
toolkit's own. Then look at the screen in a browser yourself, wide and at 390px, for what no check sees.

## 5. Report

Say which components you used, what each check found and what you could not verify (a check you did not run, what
you did not see in a browser). For a review, give what `docs/design-laws.md` asks for: the job and the tasks, what is missing, then its table.

For an app with `@acaprino/imago` in its dependencies, read `node_modules/@acaprino/imago/docs/design-file.md` before editing the shell. Use the layouts and commands in `node_modules/@acaprino/imago/docs/using-imago.md`. Run `npx --no imago-check --root .` after the change.
