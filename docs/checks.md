# Checking a Sigrid app

Run commands in the app workspace where the dependency and check configurations belong.
Use `npm exec --no --` to run the local tools. The final `--` passes flags such as `--json` to Sigrid. The toolkit repository has its own [maintainer commands](../AGENTS.md#work-on-the-toolkit-itself).

For the optional `sigrid-canvas-mcp` stdio command and its input file, see
[Agent handoff](design-canvas.md#agent-handoff). Measure the actual app when checking a design request.

For a launcher, exercise both temporary and persistent Matrix, a missing target, and preset recall before activation.
Use `sigrid-catalog --search "avvio rapido"` and [the paired selection guide](patterns.md#paired-choices-and-quick-launch).

## Search the showcase

`sigrid-catalog --search QUERY [--json]` searches the installed [showcase index](../agents/discovery.json)
offline by pattern, UX task, screen title and app name. Scenarios also include their area and visual
family. English and Italian terms can be combined in any order.

```bash
npm exec --no -- sigrid-catalog --search "bottom sheet"
npm exec --no -- sigrid-catalog --search "Airbnb prenotazione" --json
npm exec --no -- sigrid-catalog --search "Stripe data console pagamento fallito" --json
npm exec --no -- sigrid-catalog --search "numero di persone"
npm exec --no -- sigrid-catalog --search "diagramma sequenza"
npm exec --no -- sigrid-catalog Diagram diagramPlugin validateDiagram
```

Describe a need in a few words to find a part for it, then compare the result with
[Choose the control by the need](screen-rules.md#choose-the-control-by-the-need).

Each result gives a title and an `href` relative to the showcase root. A flow identifies the example app,
reference URL, flow type, pattern labels, screen titles and related demo IDs. A demo lists related studies and its import snippet when
available. Both can list IDs under `scenarios`. Use `sigrid-catalog NAME` for the precise export and props.

A result with `kind: "scenario"` opens a local exercise. For example, the Stripe search above finds
`?view=ux-flows#case-071`. Its `relatedStudy` field identifies `flow-study-stripe` for comparison.
Read that study's `source` to check the original reference. An independent scenario omits `app`,
`relatedStudy` and `source`. Browser-local imports stay in the gallery.
When no entry has every word, the search lists up to five demos that share at least two words and half of the
query, under “Closest parts”. In JSON they carry `partial: true`. Check that the part does the job before using it.
Exit codes are 0 for matches, 1 for no match (an empty JSON array) and 2 for invalid arguments.

## Before running a review

Follow the [read-only review rules](../AGENTS.md#read-only-reviews). Inspect the configured URLs and
`serve` command first. Even with explicit URLs the project can still supply `serve`. When a trusted
preview is already running, check `npm exec --no -- sigrid-audit --help` for `--no-serve` before using it.

```bash
npm exec --no -- sigrid-audit --url http://localhost:5173/ --no-serve --json
```

`--no-serve` works with `sigrid-look` too. It suppresses the server command only. Loading a page can
still trigger app behaviour. Use disposable data and isolated services for state changes.

## Choose the coverage

| Goal | Command | What it covers |
|---|---|---|
| Check a new starter | `npm run build && npm run audit && npm run look` | Types and build, static audit, then browser checks with a separate exit status |
| Inspect the source rules alone | `npm exec --no -- sigrid-check` | Tokens, commands and surfaces, plus `own-class` when enabled |
| Audit an existing app | `npm exec --no -- sigrid-audit --json` | Source rules plus theme, layout and flow checks. The browser step is skipped by default. |
| Include all configured pages | `npm exec --no -- sigrid-audit --look --json` | Reads `pages` and optional `serve` from `sigrid-look.config.json` |
| Inspect a rendered page directly | `npm exec --no -- sigrid-look http://localhost:5173/` | Measures that URL at 390px and 1440px in light and dark by default |
| Inspect a dialog or later step | [Run `auditPage` in Playwright](#measure-a-state-after-an-interaction) | Measures the state you reach in the test |

For implementation work in a trusted project without a browser configuration, provide its actual URLs and dev command.
Repeat `--url` for each page. Explicit URLs replace the configured list. Omit `--serve` if the server is already running.

```bash
npm exec --no -- sigrid-audit --url http://localhost:5173/ --url http://localhost:5173/#settings --serve 'npm run dev' --json
```

The starter measures Start and Settings. Keep `pages` current as routes are added. To measure only one combination, use `--width 390 --scheme dark`.
`--width`, `--scheme`, `--wait` and `--browser` alone do not enable browser checks in `sigrid-audit`.

## Read the audit report

- `scorecard` has five entries. `tokens` comes from `sigrid-check`. `theme-color` checks recognized literal seeds
  and palette IDs, direct token overrides, external icon imports and scheme switches. `layout-scale` checks
  named classes, viewport heights, physical sides, internal DOM queries and guard escapes. `adhd-flows` flags
  patterns such as discard prompts, red overdue labels and oversized choice groups. `browser-look` runs
  `sigrid-look` when requested.
- Review `themesChecked` for the seeds the tool actually resolved from `colorPalette`, `extendTheme`,
  `defineTheme` or `paletteDef`. It reports primary label/fill and accent/paper contrast in light and dark.
  Dynamic values, indirect configuration and additional theme overrides need review in the running app.
  An empty list gives no evidence about seed contrast.
- Check `files` and `root` for the intended scope. A positional folder overrides `root` in `sigrid-check.config.json`
  (default `src`). The config's `rules` covers source checks and `auditRules` covers the extra static checks.
  The browser has its own config and rules.
- `source` carries the source checker’s file count, coverage, known findings and resolved exceptions.
  `source.coverage.disabled` lists the Sigrid source rules that are off, including `own-class` when omitted
  or disabled. The text report prints these under `Source rules off`. This is a coverage gap and leaves
  the exit code unchanged. Report the gap and enable `own-class` for app work.
  `browser` is `null` when the browser did not run. Otherwise `browser.views` records each URL, width,
  scheme, touch mode, measured element count, HTTP status when available, and rules checked.
  Check every expected combination. Confirm that the intended screen actually loaded.
- `browser.coverage` lists rules checked in at least one view, disabled rules and remaining gaps.
  `browser.knownFindings` keeps toolkit issues separate. The top-level `findings` list includes `where` and
  `views` for browser issues. Use this evidence directly. No second browser run is needed.
- Follow `manualChecks` with a [screen review](design-laws.md#the-procedure). Report the file and line
  or page, element and affected views for each issue. Separate remaining gaps from verified results.

### Exit codes

| Exit | Meaning | What to do |
|---|---|---|
| `0` | All requested checks completed without new findings | If browser coverage is required, confirm `scorecard["browser-look"].status` is `pass` and inspect `browser.views`. A source-only run leaves the browser `skipped`. |
| `1` | Errors or warnings | Fix the source or page. `no-source-files` means no eligible files. `http-status` flags an unsuccessful HTTP response and `empty-page` flags a view with no measurable content or applicable rules. |
| `2` | Invalid setup or requested check unavailable | Inspect stderr. Inspect `scorecard["browser-look"].note` for startup failures. If navigation or readiness failed, `browser.incomplete` is true and the other views are retained. Both cases make `passed` false. |

For a blank view, verify the URL and set `wait` to a visible element that identifies the screen.
An HTTP success alone cannot distinguish the intended app from a login page or another local server.

### Release differences

Use the installed command's `--help` and its report fields. The published v0.0.34 package predates
`--no-serve` and the combined `browser` details. With that version, inspect the configured server command
before any browser check, run `sigrid-look --json` for the view details, and independently verify the
source count, HTTP response and visible content. A skipped or empty run could exit successfully.

That release exports `auditPage` from `@acaprino/sigrid/page-audit` but omits it from the catalogue.
Read `bin/page-audit.d.mts` for the types. In a checkout or package with the updated catalogue,
`npm exec --no -- sigrid-catalog auditPage AuditOptions` also shows the imports. To test unpublished
changes, follow [the local build instructions](../README.md#from-this-checkout).

## Source rules

```bash
npm exec --no -- sigrid-check            # the sources in ./src against DESIGN.md
npm exec --no -- sigrid-check app/ui     # another folder
npm exec --no -- sigrid-check --json     # for a tool
```

`--no` declines installation of missing commands. With local dependencies the direct equivalent is
`node node_modules/@acaprino/sigrid/bin/sigrid-check.mjs`. The checker reads files without building the app.

Enable the app-specific class rule in `sigrid-check.config.json` alongside `package.json`. The starter already includes it.

```json
{
  "rules": {
    "own-class": "error"
  }
}
```

| Check | What to fix |
|---|---|
| Token and effect rules | Replace literal colours, Tailwind palette classes, arbitrary off-scale sizes, gradients, backdrop blur, emoji and custom CSS fonts with Sigrid parts and tokens. |
| `command-with-onclick` | Give a `Button` one action. Remove the parallel `onClick` when using `command` or `onAction`. |
| `inline-button-row` | A `Button size="inline"` has an explicit full width such as `w-full` or a literal 100% width. Choose a [row or padded action](screen-rules.md#actions-progress-and-navigation). On by default, independently of `own-class`. |
| `surface-nesting` | Remove nested cards, quiet cards and sunken surfaces such as `bg-paper-2` or a quiet `Metric` inside a card. |
| `screen-first` | Import every screen instead of loading it with `lazy`, and draw a screen's structure while its data load: a `Loading` with `Skeleton` shapes in the region that waits, never `null`, a spinner or an empty `Loading` for the whole component (R15). On by default. |
| `own-class` | Compose the layout with toolkit parts. This rule flags hand-written classes, class-setting code and app stylesheets. It defaults to off in the CLI. |

Use `sigrid-audit` for additional patterns, including named classes such as `rounded-xl` and `font-bold`.
Review inline styles and combinations such as a border plus a shadow by hand. Check the rendered result
for focus, contrast and layout.

### Keep exceptions narrow

The scanner reads comments and string literals. If a number like an invoice ID resembles a hex colour,
preserve the actual content and annotate the line above with the rule and reason. For example, use
`// design-check-ignore-next-line color-value: invoice identifier` or the JSX equivalent
`{/* design-check-ignore-next-line color-value: invoice identifier */}`.

Keep the starter's exceptions for the brand seed and the Tailwind entry stylesheet. The seed has a
`color-value` annotation on the preceding line. The stylesheet uses
`/* design-check-ignore own-class: imports Tailwind and the toolkit fonts and theme */`.
Keep the stylesheet limited to the setup in [the starter](../agents/starter/src/app.css).
Never disable a rule to clear a finding.

A drawing that [belongs to one product](../AGENTS.md#what-belongs-to-one-product) has classes and a stylesheet of its
own. Keep it in one folder and list that folder under `ignore`, for example `"components/home/body/**"`. The screens
that use it stay under every rule.

## The page as drawn

`sigrid-look` measures the rendered page, including computed styles and the rectangles of visible elements.
Pass the URLs directly or keep them in `sigrid-look.config.json`.

For [actions, progress and navigation](screen-rules.md#actions-progress-and-navigation), add interaction
checks to the initial measurements where the screen uses those features.

1. Compare a read-only summary and an actionable item with the pointer away. Repeat on touch and in RTL.
2. With motion off and forced colours on, distinguish waiting, partial progress, success and failure.
3. Filter a long sidebar and focus a destination other than the current one. Resize from 1440px through
   the rail to 390px, open the drawer and return. Check focus separately from selection. Repeat with
   the caret in a page field and verify the same draft and selection.
4. In a disposable draft, select text, choose **Ask every time**, paste formatted content and cancel.
   Repeat with **Plain text** and undo the paste in one step.

```bash
npm exec --no -- sigrid-look http://localhost:5173/            # that page at 390px and 1440px, in light and in dark
npm exec --no -- sigrid-look http://localhost:5173/ http://localhost:5173/#settings --width 390 --scheme dark
# The next commands use pages from sigrid-look.config.json
npm exec --no -- sigrid-look --wait '[data-slot="app-shell"]'  # wait for the frame before measuring
npm exec --no -- sigrid-look --serve 'npm run dev'             # starts the app with that command, and stops it at the end
npm exec --no -- sigrid-look --json                            # for a tool
```

Sigrid includes the Playwright driver. It looks for a browser already installed by Playwright, Chrome
or Edge. Select a channel with `--browser chrome` or give an executable path with `--browser` or
`SIGRID_LOOK_BROWSER`. If no browser is available, the command exits with code 2 and prints setup
instructions. Report that gap before claiming coverage. Get permission before installing a browser.

With `--serve` or a configured `serve` command, the tool checks the first URL, starts the app only when
needed and stops only the server it started. Widths below 600px use touch input.

`sigrid-look` requests reduced motion in every browser context, including runs through `sigrid-audit --look`.
To check how a change moves, [exercise the interaction separately](#check-motion-during-an-interaction).

Also check [reading and copying text](reference.md#reading-and-copying-text) and
[native-first 96 DPI rendering](../DESIGN.md#native-first-gui-craft-owners-rule-of-2026-12-31) manually. A visible
ellipsis can pass `clipped-text` while the missing value remains inaccessible. Recover it with
a tap and with Tab. Press the next action once and check that it fires on the first attempt.
Switch between two loaded fonts and check that only clipped values gain a Tab stop.
Verify the hierarchy in context, inspect 12–16px text crispness, 16px icon edges, sidebar/hairline pane separation
and bordered search fields at 100% desktop scaling (1dppx), and try copying an identifier in the work area and inspector.

| Rule | What it finds on the page |
|---|---|
| `type-size` | text outside the base 12, 13, 14, 16, 18, 20 and 24px scale and any additional sizes allowed by the active theme or component |
| `type-leading` | a heading with three or more lines of text and line height below 1.4, excluding clamped and ellipsized headings |
| `type-weight` | weights outside 400, 500 and 600, allowing 700 or 800 where the active theme or role declares it |
| `spacing` | a padding or a gap off the scale of space (2, 4, 8, 12, 16, 24, 32, 48, 64px, and multiples of 8 from 32px): 6, 10, 14 or 20px between elements. A padding may also be the density's (`--pad-*`, `--row-pad`) or the room kept beside a control (its height and a step); inside a control the 2px half step is allowed, as for its height |
| `radius` | a corner under the theme's smallest radius or over 6px more than its largest, that is not round |
| `inline-style` | a colour, a size, a space, a radius or a shadow written by hand in a `style` (a `var(--…)` is not; a colour of the data up to 44px is a dot or a swatch) |
| `row-padding` | visible text or an icon within 1 CSS pixel of either inside edge of a full-width interactive row. Checks Sigrid buttons and rows even at rest and custom controls with a visible fill in the measured state. Inline links and icon-only actions are excluded. |
| `contrast` | text under 4.5:1 on what is drawn behind it (3:1 from 24px; a label on a fill, 3:1 and APCA 65, as the engine holds it) |
| `clipped-text` | text cut by a box that hides what overflows it, with no ellipsis or clamp to show the cut, and a label wider or taller than its control (a label on two lines in a 36px segment) |
| `target-size` | in a phone's view, a control that answers a finger on less than 36px, counting the area the toolkit lays around it |
| `overlap` | two controls drawn over each other, neither inside the other (a chip's remove button under a button beside the field); the one underneath is named |
| `overflow` | a part that leaves the window or the frame sideways, and a page that scrolls sideways |
| `clipped-content` | a control, a label or a line of text cut by a box that hides what overflows it and does not scroll (a task cut by its widget); what is wholly hidden, inert or `aria-hidden` is not |
| `one-primary` | multiple solid primary actions in a region, including the centre action of `BottomTabs` unless its `emphasis` is `quiet` (R3), where the page is not a production build |
| `surface-order` | a sunken tray or a card inside a raised card (R4), where the page is not a production build |
| `group-align` | a group heading, menu/palette/sidebar/drawer header or list search magnifier horizontally offset (>1.5px) from the inline-start edge of the row content below it (icons, indicators or labels, ignoring hover/selection highlight boxes) |
| `place-blank` | after pressing another place of the navigation (the one marked `aria-current="page"`), a first frame with an empty content or a spinner alone, or a link that opens a new document (R15) |
| `place-late` | the heading of the next place drawn more than 100ms after the press: a lazy screen, or a screen that waits for its data before its structure (R15) |
| `place-shift` | a layout shift above 0.05 in the content after the press: skeletons not the size of what they stand for, or values that push the page when they land (R15). Measured where the browser reports layout shifts (Chromium) |
| `place-kept` | the first place, left scrolled and opened again, drawn again from nothing or at another scroll (R15) |
| `reduced-motion` | a part that keeps a transition or animation time although the view asks for reduced motion (an endless loop is named as such). Sigrid's parts stand still there, so a finding is the app's own style or a library's. A movement that follows the person's scroll is passed over. Read only where the view asks for reduced motion, as every view of `sigrid-look` does |

The `place-*` rules move through the app once at each width, in the first scheme: they press up to three other
places of the navigation, watch the content for 800ms after each press and come back to the first place. A page
with no navigation that marks its current place says so under «Not checked». In a Playwright test of the app, run
the same measure with `await page.evaluate(auditPlaces, { limit: 3 })` from `@acaprino/sigrid/page-audit`.

A finding includes the page, affected views, element, nearby text and rule. Find the component using
the text and its surrounding region. `known` identifies issues already recorded against the toolkit.
Report them separately and avoid workarounds in app code.

### Configure the browser

The starter uses this `sigrid-look.config.json` in the app root.

```json
{
  "serve": "npm run dev",
  "pages": ["http://localhost:5173/", "http://localhost:5173/#settings"],
  "wait": "[data-slot=\"app-shell\"]"
}
```

Use `widths` and `schemes` to set the combinations and `wait` to select an element that signals readiness.
`rules` maps a rule to `"off"`, `"warning"` or `"error"`. For external content such as a third-party map,
`ignore` takes entries with a `selector`, a `reason` and an optional `rule`. Omitting `rule` skips every
rule for the selector. The command rejects an entry without a reason.

### Measure a state after an interaction

Use the app's Playwright setup to open a dialog, reach a later step or fill a list. In the test,
measure the state after it is ready. Pass `touch: true` for a touch context.

```ts
import { auditPage } from '@acaprino/sigrid/page-audit'

const { elements, findings } = await page.evaluate(auditPage, { touch: true })
expect(elements).toBeGreaterThan(0)
expect(findings.filter((finding) => !finding.known)).toEqual([])
```

Read `checked` and `notChecked` on the returned report for coverage. Verify accent placement, navigation
icons and the screen's hierarchy yourself.

For each changed [interactive row](screen-rules.md#actions-progress-and-navigation), inspect the resting,
hover, keyboard focus, active (pointer down) and selected states that apply. Use a long title in a narrow
column. Check both ends of the highlight, including the trailing icon, in light and dark and in both text
directions. Run `auditPage` while the state is visible. A normal page scan does not move the pointer
through these states. Record which states you saw and which remain unverified. Use isolated data for
presses that could change anything.

For R14, compare states in the same viewport. A single `auditPage` call measures one state. In Playwright,
record each shared control's `boundingBox()` and check that it stays fully in view with the same position
and size after each interaction. In a walkthrough, try a short step, a long one, expanded details, Back
and the final action. Check that the body scrolls independently and each new step starts at the top.

### Check motion during an interaction

1. In Playwright, call `await page.emulateMedia({ reducedMotion: 'no-preference' })` and enable animations in the app.
   Repeat one action under Rich, Calm and Minimal using the [motion guide](motion.md) to identify what should move.
   Minimal keeps basic feedback for presses, state changes and waiting.
2. Reverse the action or update the value again before it settles. Check that focus stays usable, the latest value
   is readable and the next press reaches the intended control.
3. Repeat with animations off, then with animations on and `reducedMotion: 'reduce'`. Check that the same content
   and controls are immediately available, including by keyboard.

Toolkit contributors working inside Sigrid's repository follow the full per-component and per-system Playwright bench
specification in [`maintainers/testing.md`](../maintainers/testing.md) alongside `auditPage`.
