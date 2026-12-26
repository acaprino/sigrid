# Sigrid Testing Framework

This guide specifies how Sigrid is tested — test types, boundaries, the isolated browser bench harness, shared Playwright contract helpers, authoring rules, copy-paste templates, and the procedures for adding new components, adapting tests after system changes, and retiring legacy jsdom UI tests.

Every new component, subpath or core system change in Sigrid MUST follow this framework.

---

## 1. Test Pyramid & Ownership Boundary

Sigrid splits automated verification cleanly into four layers. Never duplicate browser layout or widget interaction assertions in jsdom when a Playwright E2E spec owns them, and never move fast pure-math contracts out of Vitest.

The one exception is `showcase/canvas/antidraw`, code copied from Antidraw together with its jsdom tests. Keep both close
to upstream, as [its README](../showcase/canvas/antidraw/README.md) says. What Sigrid Canvas does in a browser is tested in
`test/browser/systems/design-canvas.spec.ts`.

| Layer | Runner & Location | What belongs here | What does NOT belong here |
|---|---|---|---|
| **1. Pure unit & static contracts** | Vitest (`test/*.test.ts`, slim `test/*.test.tsx`) | Layer boundaries (`layers.test.ts`), token/palette/OKLCH contrast math, pure models/parsers/sanitizers/physics (`schedule-model`, `data-table-columns`, `widget-grid-engine`, `motion-primitives`, `rich-text` sanitizer, document/stream models), i18n word parity, CLI tools (`sigrid-audit`, `sigrid-catalog`, `sigrid-new`), export & release checks, and mocked host-boundary traps (fake-timer debounces, `QuotaExceededError`, rejected clipboard, `window.open` print popup, React `StrictMode` double-mount). | Real layout geometry, CSS tokens/RTL rendering, pointer/touch gestures, floating overlay positioning, keyboard focus choreography, visual audit rules. |
| **2. Core system E2E specs** | Playwright (`test/browser/systems/<system>.spec.ts`) | Cross-cutting toolkit engines mounted in the isolated bench: `sound-system`, `color-system`, `themes`, `app-shell`, `motion-system`, `typography-system`, `icons-system`, `native-host` (the marks of a Tauri host and what the stylesheet answers them). `motion-stillness` opens every bench part with motion off and with reduced motion and fails for one that keeps a transition or animation time, so a new part is covered as soon as it has a bench. | App-specific showcase flows or duplicating individual component edge cases. |
| **3. Per-component E2E specs** | Playwright (`test/browser/components/<part>.spec.ts`) | One isolated bench + spec per component or cohesive family across primitives, components, layouts, assemblies, and optional subpaths (`/motion`, `/generative`, `/table`, `/chart`, `/dock`, `/graph`, `/rich-text`, `/terminal`, `/widget-grid`, `/virtual`, `/reorder`, `/avatar-picker`, `/code`, `/markdown`, `/mermaid`, `/geo-map`). | Hard-coded dependencies on showcase routes or multi-page showcase state. |
| **4. Showcase integration** | Playwright (`test/browser/*.spec.ts`) | Full showcase shell navigation, legacy URL hash redirects, theme/look panels, example previews and Antidraw layout intake, starter flows. | Low-level component edge cases already proved by a component bench spec. |

---

## 2. Isolated Bench Architecture

Component and system E2E specs never depend on showcase demos or routes. They mount into a dedicated, lazy-loaded harness built alongside the showcase production bundle:

- **Entry HTML & host**: [`showcase/test-bench.html`](../showcase/test-bench.html) and [`showcase/test-bench.tsx`](../showcase/test-bench.tsx)
- **Lazy registry**: [`showcase/bench/registry.ts`](../showcase/bench/registry.ts) (`BENCH_PARTS`)
- **Per-part bench module**: `showcase/bench/<id>.tsx` (default-exported React component)
- **Shared contract helper**: [`test/browser/helpers/component-contract.ts`](../test/browser/helpers/component-contract.ts)

### URL Parameters

`/test-bench.html?part=<id>` accepts:

| Param | Values | Default | Purpose |
|---|---|---|---|
| `part` | Key of `BENCH_PARTS` | required | Lazy-loads `showcase/bench/<id>.tsx` and marks `[data-bench-ready="<id>"]` when mounted |
| `scheme` | `light` \| `dark` | `light` | Initial colour scheme |
| `dir` | `ltr` \| `rtl` | `ltr` | Initial writing direction (`document.documentElement.dir` + `WritingDirectionProvider`) |
| `theme` | `base` \| any `ThemePresetId` | `base` | Initial theme preset |
| `motion` | `off` \| `quiet` \| `calm` \| `premium` | `off` | Initial `MotionProvider` + `applyMotionSettings` state |
| `width` | positive px integer | fluid | Initial `--bench-stage-w` width on `[data-bench-stage]` |
| `fullscreen` | `1` | omitted | Uses a `h-dvh` stage without outer `p-4` padding (for `AppShell`, `Schedule`, `SplitPane`, `Sidebar` shells) |
| `sound` | `on` | off | Enables `InteractionSound` at mount |
| `soundPack` | any `InteractionSoundPackId` | `precision` | Initial procedural Web Audio pack |

### Live In-Place Controller (`window.__sigridBench`)

The bench host exposes `window.__sigridBench` so Playwright specs mutate stage width, scheme, writing direction, motion preset, theme, and sound **in place without reloading the page**, proving that DOM state, open overlays, and keyboard focus survive live changes:

- `setStageWidth(px: number | null)` — resizes `[data-bench-stage]` via `--bench-stage-w`
- `setScheme('light' | 'dark')`
- `setDir('ltr' | 'rtl')`
- `setMotion('off' | 'quiet' | 'calm' | 'premium')`
- `setTheme('base' | ThemePresetId)`
- `setSound({ enabled?, pack?, volume?, respectReducedMotion? })`
- `getEvents()` / `clearEvents()` — reads or resets events captured by `useInteractionEvents`

### Shared Helper API (`test/browser/helpers/component-contract.ts`)

Always import from `../helpers/component-contract`:

- `openBench(page, part, options?)` — navigates to `/test-bench.html`, attaches `pageerror`, `console.error`, and unexpected audio-asset network listeners, waits for `[data-bench-ready="<part>"]` + 2 animation frames, paces the page's keys and mouse presses by two frames each (see the pitfalls below), and returns `{ stage, errors, audioRequests, assertNoErrors }`. Always call `assertNoErrors()` at the end of every test.
- `installAudioSpy(page)` / `getAudioSpy(page)` / `resetAudioSpy(page)` — observes real Web Audio `AudioContext`, `OscillatorNode.start`, and `AudioBufferSourceNode.start` calls without mocking Web Audio away. Call `installAudioSpy(page)` *before* `openBench`.
- `waitFrames(page, count = 2)` — waits `count` real `requestAnimationFrame` ticks for `ResizeObserver`, Floating UI, and layout to settle.
- `setStageWidth(page, widthPx)` — resizes `[data-bench-stage]` live and waits 3 frames.
- `escapeLayer(page, overlay)` — presses Escape once the open dialog or popover listens for it (Ark marks it with `--layer-index` a frame after it shows and takes the focus). Use it instead of `page.keyboard.press('Escape')` to close an overlay.
- `setBenchState(page, patch)` — switches `scheme`, `dir`, `motion`, `theme`, and/or `sound` live and waits 2 frames.
- `setDensity(page, density)` — puts a density preset on the page as `applyDensity` does and waits 2 frames. A bench opens at `normal`: leave it there for the steps that follow.
- `watchArrivals(page)` / `readArrivals(page)` — records the choices of an opening `Select`, `DropdownMenu` or `SearchableSelect` whose fade starts (`popup-items`), with each delay and time. Call `watchArrivals` before the gesture and under `reducedMotion: 'no-preference'`.
- `getInteractionEvents(page)` / `clearInteractionEvents(page)` — asserts interaction-bridge events emitted by commands and controls.
- `expectNoHorizontalOverflow(container)` — asserts `document.documentElement` and `stage` overflow `<= 1px` and zero interactive controls spill outside `stage`.
- `expectTouchTargets(container, minPx = 44)` — verifies visible enabled controls expose effective hit areas `>= minPx` (counting `.touch-area` `::after` pseudo-elements).
- `expectCleanAudit(page, options?)` — runs Sigrid's real [`auditPage`](../bin/page-audit.mjs) and fails on any non-`known` finding (`type-size`, `type-weight`, `spacing`, `radius`, `inline-style`, `contrast`, `clipped-text`, `target-size`, `overlap`, `overflow`, `clipped-content`, `one-primary`, `surface-order`, `group-align`). Pass `{ touch: true }` inside mobile tests.
- `expectResponsiveSweep(page, stage, options?)` — runs a complete live sweep across desktop (`1440×900`) → tablet (`768×1024`) → phone (`390×844`) → desktop (`1440×900`), then container widths (`[720, 360, 240]` or custom `containerWidths`), then `light`/`ltr`, `dark`/`ltr`, and `light`/`rtl` with `expectNoHorizontalOverflow`, `expectCleanAudit`, and optional `preserveState` callback after every step.

What the two engines let a test do differently is in [`test/browser/helpers/engines.ts`](../test/browser/helpers/engines.ts): `FINGER_MOVES_IN_CHROMIUM_ONLY` (the reason for a step that moves a finger, see the pitfalls below), `allowClipboard(context)` (the clipboard permissions each engine knows) and `RESIZE_OBSERVER_LOOP`, which `openBench` leaves out of the errors because Playwright reports it in WebKit only.

---

## 3. Mandatory Verification Matrix

Every per-component spec must include a desktop test (`1440×900`) and a touch mobile `test.describe`
(`viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true`). Cover every applicable dimension.
Additional tests can isolate behavior that needs a different browser setting.

| Dimension | Required checks |
|---|---|
| **Behavior & contracts** | Controlled & uncontrolled state transitions, primary and secondary callbacks, disabled / `readOnly` / invalid / error / empty / loading states, async abort / stale-echo guards (for async controls/editors/assistants), and `WordsProvider` + `ITALIAN_WORDS` localization when the component renders words or locale-formatted values. |
| **Pointer interaction** | Click, hover, drag/resize, right-click / context menu, outside-click dismissal, and `pointercancel` rollback where gestures exist. |
| **Keyboard & focus** | Tab order, roving `Arrow` keys, `Home`/`End`/`PageUp`/`PageDown`, `Enter`/`Space`, layered `Escape` dismissal (must not bubble to outer modals/dialogs when closing an inner menu/popover/drag), and focus restoration to the opener or expected target. |
| **Touch mobile (`390×844`)** | Real `.tap()` (and touch drag/swipe where supported), `>= 44px` hit areas via `expectTouchTargets` (or slot-scoped equivalent for Ark visually hidden checkbox inputs), zero horizontal overflow, and `expectCleanAudit(page, { touch: true })` in **light**, **dark**, and **RTL**. |
| **Live resizing** | `expectResponsiveSweep` across `[1440, 768, 390, 1440]` viewports AND `[720, 360, 240]` container widths without reloading, asserting state persists (`preserveState`) and container-query / compact fallbacks activate cleanly (e.g. narrow dock collapse, compact schedule dot grid, stacked scope toggles). |
| **RTL & schemes** | Live toggle to `dir="rtl"` verifying **physical layout mirroring** via `getBoundingClientRect()` or `Range` geometry (column order, slider fill direction, arrow key inversion, logical `text-align: end`, sticky pin side), plus live `light` ↔ `dark` scheme checks. |
| **Motion & reduced motion** | For core parts and `@acaprino/sigrid/motion`, [test the named movement](#testing-motion) with the same interaction across presets, overrides and reduced motion. |
| **Audio & interaction bridge** | For sound-emitting parts or `sound-system`: verify real procedural Web Audio nodes start via `installAudioSpy`, `audioRequests` stays empty (zero `.wav` fetches), reduced-motion mute rule holds, and `getInteractionEvents` records expected cues. |
| **Design rules (R1–R14)** | `expectCleanAudit` enforces contrast, typography scale, spacing scale, radii, inline styles, clipping, overlap, R3 (`one-primary`), R4 (`surface-order`), and `group-align`. For guided multi-step flows (`Wizard`, `Steps`, stateful headers), also assert **R14** by comparing shared control `boundingBox()` coordinates before and after transitions. |

### Testing motion

Start with the component's trigger and named movement in the [motion guide](../docs/motion.md).
[Sigrid's Playwright configuration](../playwright.config.ts) requests reduced motion by default. To see movement,
set `await page.emulateMedia({ reducedMotion: 'no-preference' })`. For parts that inherit the bench provider,
pass `{ motion: 'premium' }` to `openBench`.

1. Compare Rich (`premium`), Calm (`calm`), Minimal (`quiet`) and `off` with `setBenchState`.
   Minimal keeps the provider enabled for essential feedback. `off` disables it.
2. Observe the target during the change. The [agent workflow tests](../test/browser/components/agent-workflows.spec.ts)
   register a `transitionrun` listener before the gesture and check the affected property. For springs, inspect geometry or
   an intermediate value. Cover a disabled movement, a non-default pace and the relevant speed or effect overrides.
3. Interrupt the action. Verify the latest state, text, focus and final geometry. For example, the
   [gallery test](../test/browser/motion-gallery.spec.ts) changes a count twice and keeps the selected view
   when reduced motion takes effect. Keep component tests on their isolated benches.
4. Test local `animated={false}` and system `reducedMotion: 'reduce'` separately with the provider enabled.
   Check for immediate state changes, intact `textContent` and no lingering effects. Verify keyboard navigation
   and that closing content leaves the tab order immediately.
5. Fold bug fixes and motion regressions into the owning `test.step` of the existing component or system spec via live `setBenchState` (avoid adding a new top-level `test()` page load per fix), and assert user-visible invariants across realistic travel distances (including tall vertical lists, not just narrow horizontal controls) rather than locking arbitrary overshoot percentages into unit tests.

#### Navigation marks

Use the [sidebar test](../test/browser/components/sidebar-rail-drawer.spec.ts) for the
[navigation row behaviour](../docs/motion.md#navigation-rows) and the
[motion system test](../test/browser/systems/motion-system.spec.ts) for `HoverFollow`. A check of the final
state alone misses a frame with the tint on the wrong row, a double hover fill, or a stall on inter-row gaps.

1. Enable Rich in place (test both base chrome and `ashfall` quiet chrome). Verify navigation containers mount
   no `[data-slot="hover-highlight"]`, no `[data-hover-follow]` and no `[data-slot="highlight"]`. Hover unselected
   rows (including a row with trailing controls) and confirm the hovered row paints its own tint immediately while
   the row left clears to transparent.
2. Press a distant row in another group for about 80 ms, then travel back (including a row with trailing controls).
   While held, the current row keeps its whole tint and the pressed row has a lighter press tint.
3. Record from `pointerup` and on each animation frame after it, with the pointer still. From the first
   frame after the release the chosen row has the whole selection fill (on its surface when it has
   controls), the row left has lost it, and no `[data-slot="highlight"]` or `[data-slot="hover-highlight"]`
   appears. Check `aria-current` on activation.
4. For `HoverFollow` (`ItemList` and standalone lists), verify fast critically-damped settling in Rich, zero
   opacity dip across inter-row gaps, monotonic pointer reversal without stepping backward (within 1.5 CSS px),
   and transparent row `:hover` fills under `[data-chrome="quiet"]` (`ashfall`) so `HoverFollow` never doubles up.

Run `npm run test:browser -- sidebar-rail-drawer.spec.ts motion-system.spec.ts` from the repository root.

---

## 4. Bench Authoring Rules

A bench that breaks Sigrid's design rules will fail `auditPage` or give false negatives. Follow these rules in every `showcase/bench/<part>.tsx`:

1. **Zero inline `style={{...}}`** on resting bench elements (dynamic visual demos that truly require CSS variables may set `var(--…)` only; `auditPage` flags hard-coded colours, sizes, spaces, radii, and shadows).
2. **Zero custom CSS classes** — lay out exclusively with Sigrid primitives (`Column`, `Cluster`, `Split`, `Grid`, `Cell`, `Separator`, `Heading`, `Text`, `Panel`) and Sigrid utility tokens (`bg-paper`, `border-line`, `min-w-0`, etc.).
3. **One `<h1>` per bench** (`<Heading level={1}>… bench</Heading>`), with section headings at level `2` (`Heading level={2}`) and subsections at level `3`. Never skip heading levels.
4. **R3 — At most one solid primary `Button` per region / bench page.** Use `variant="outline"` or `variant="ghost"` for bench harness buttons so only one primary CTA exists on screen at a time.
5. **R4 — Zero nested raised cards.** Never place a `Card` inside another `Card` or inside a `WidgetGrid` tile.
6. **Zero external network fetches.** Generate inline SVG data URIs (`data:image/svg+xml,…`) for pictures/covers and inline silent PCM WAV data URIs for audio (see [`showcase/bench/media.tsx`](../showcase/bench/media.tsx)).
7. **Deterministic telemetry that wraps at `240px`.** Expose a single `<Text variant="muted" data-testid="<part>-telemetry">` readout using short, space-separated `key:value` pairs (`count:2 state:open`). Never concatenate long unbroken strings (`> 20` characters without spaces), which overflow a `240px` stage.
8. **Host-locale independence.** Any component using `Intl.NumberFormat` or `Intl.DateTimeFormat` inherits the host OS locale unless wrapped in `<WordsProvider locale="en-US">` (or `locale="it-IT"` with `ITALIAN_WORDS` for Italian checks). Always pass an explicit `locale` in the bench so tests pass identically on Italian, US, and CI hosts.
9. **Fullscreen shells only when needed.** Pass `openBench(page, '<part>', { fullscreen: true })` only for full-height shells (`app-shell`, `schedule`, `split-pane`, `sidebar-rail-drawer`) that own viewport height.
10. **Ark UI visually hidden checkbox/radio inputs.** Ark's `<input type="checkbox">` / `<input type="radio">` is a visually hidden 1×1 element inside a `>= 44px` control (`[data-slot="checkbox-control"]`). In mobile specs containing Ark checkboxes/radios, check `[data-slot="checkbox-control"]` alongside visible buttons/inputs/textareas AND always run `expectCleanAudit(page, { touch: true })`.

---

## 5. Templates for New Components & Systems

### Bench Template (`showcase/bench/<part>.tsx`)

```tsx
// Isolated bench for `<Part>` (behavior, interaction, resizing, RTL and adaptivity).
import * as React from 'react'
import { WordsProvider } from '../../src/index'
import { Button, Cluster, Column, Heading, Separator, Text } from '../../src/primitives'
import { Part } from '../../src/components'

export default function PartBench() {
  const [value, setValue] = React.useState('initial')
  const [changes, setChanges] = React.useState(0)

  return (
    <WordsProvider locale="en-US">
      <Column gap="lg">
        <Column gap="xs">
          <Heading level={1}>Part bench</Heading>
          <Text variant="muted" data-testid="part-telemetry">
            value:{value} changes:{changes}
          </Text>
        </Column>

        <Column as="section" gap="md" data-testid="part-main-section">
          <Heading level={2}>Interactive part</Heading>
          <Part
            value={value}
            onValueChange={(next) => {
              setValue(next)
              setChanges((n) => n + 1)
            }}
          />
          <Cluster gap="sm" wrap>
            <Button variant="outline" size="sm" onClick={() => setValue('initial')}>
              Reset
            </Button>
          </Cluster>
        </Column>

        <Separator decorative />
      </Column>
    </WordsProvider>
  )
}
```

Register it lazily in [`showcase/bench/registry.ts`](../showcase/bench/registry.ts):

```ts
export const BENCH_PARTS = {
  // ...
  '<part>': () => import('./<part>'),
} as const satisfies Record<string, () => Promise<BenchModule>>
```

### Spec Template (`test/browser/components/<part>.spec.ts`)

```ts
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

test('<Part> behavior, keyboard/pointer interaction, resizing, RTL and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, '<part>')
  const telemetry = stage.getByTestId('<part>-telemetry')

  await test.step('pointer and keyboard interactions update state cleanly', async () => {
    // Exercise real clicks, typing, arrow navigation, Escape and focus return.
    await expect(telemetry).toContainText('changes:0')
  })

  await test.step('RTL mirroring and live responsive sweep across [720, 360, 240] preserve state', async () => {
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    // Verify physical RTL geometry via getBoundingClientRect() here.
    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('value:')
      },
    })
  })

  assertNoErrors()
})

test.describe('<Part> on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interaction, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, '<part>')

    // Exercise real `.tap()` flows here.
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
```

---

## 6. Standard Procedures

### A. Adding Tests for a New Component or Subpath

1. **Classify pure vs UI contracts**:
   - Put pure algorithms, parsers, sanitizers, physics, and export-sync checks in Vitest (`test/<part>.test.ts`).
   - Create `showcase/bench/<part>.tsx` following Section 4 (all key variants, disabled/error/empty/async states, Italian words toggle if applicable).
2. **Register in `showcase/bench/registry.ts`** with a lazy `() => import('./<part>')` entry.
3. **Create `test/browser/components/<part>.spec.ts`** covering every applicable row of the Section 3 matrix (desktop + touch mobile).
4. **Verify**:
   - ESLint on the bench: `npx eslint showcase/bench/<part>.tsx`
   - Typecheck: `npm run showcase:typecheck` and `npm run typecheck:test`
   - Real browser E2E: run the spec in Chrome (see Section 7).
   - Static rules: `npm run design:check` and `npm run test:unit`.
5. **Fix real bugs in `src/`**: if the bench exposes a contrast, touch-target, RTL, focus, or overflow bug in the component, fix it in `src/` (not in the test) so every consuming app benefits.

### B. Adapting Tests When a Component or Core System Changes

Whenever you refactor a core engine (e.g. `MotionProvider` / `@acaprino/sigrid/motion`, themes, palette engine, `AppShell`, sound packs, icons) or modify a component's API/behavior:

1. **Run affected specs first** in Chrome (`test/browser/systems/<system>.spec.ts` + every `test/browser/components/<part>.spec.ts` that exercises that system) to detect regressions immediately.
2. **Add new surface coverage**:
   - New props, variants, presets, or interactive states → add controls/sections to the existing bench and assertions to its spec.
   - New subpath or major component family (such as `@acaprino/sigrid/motion` → `motion-primitives`) → add a dedicated bench + spec pair.
3. **Update changed contracts explicitly**: if an intentional design or API change alters an attribute, label, or physics curve, update the bench and spec in the same change and keep pure contract tests in Vitest aligned.
4. **Re-run** the updated specs in Chrome, `npm run test:unit`, `npm run design:check`, `npm run showcase:typecheck`, and `npm run typecheck:test`.

### C. Retiring or Slimming a Legacy jsdom UI Test (Zero Coverage Loss)

Never delete a legacy `test/*.test.tsx` blindly. Follow this exact checklist:

1. Read every `test(...)` block in the legacy file and list each distinct assertion.
2. Verify **100% of UI assertions** exist and pass in Chrome inside the replacing `test/browser/components/<part>.spec.ts` (or `systems/<system>.spec.ts`).
3. Separate any **pure non-UI or mocked host-boundary tests** that cannot or should not run in Playwright:
   - Pure math/models/sanitizers/parsers → keep in Vitest (extract to a `*.test.ts` file or slim the existing file).
   - Mocked host traps (`Storage` quota errors, rejected clipboard permissions, `window.open` print popup, fake-timer debounce/StrictMode, `pointercancel` on third-party canvas libraries, dev-only runtime guards like `surfaceConflicts()`) → keep in the slimmed Vitest file with a top-of-file comment pointing to the Playwright spec that owns UI coverage.
4. Delete the legacy file only when 100% of its assertions are superseded.
5. Run `npx vitest run <kept-file>` immediately to confirm the slimmed unit suite passes cleanly.

---

## 7. Running Locally & Known Pitfalls

### Commands

```powershell
# Every spec runs in two projects, the two engines of Tauri's web views: chromium (WebView2, Android) and webkit
# (macOS, iOS, Linux). Install both once; --project=chromium or --project=webkit runs one of them.
npx playwright install chromium webkit

# Single component or system spec (Windows with system Chrome when Playwright's headless shell is not installed)
$env:SIGRID_TEST_BROWSER='chrome'; npx playwright test --project=chromium test/browser/components/<part>.spec.ts
npx playwright test --project=webkit test/browser/components/<part>.spec.ts

# All component and system E2E suites
$env:SIGRID_TEST_BROWSER='chrome'; npx playwright test test/browser/systems/ test/browser/components/

# Isolate port and trace/output directory when running alongside another browser task
$env:SIGRID_TEST_BROWSER='chrome'; $env:SIGRID_TEST_PORT='5183'; npx playwright test --output=test-results-local test/browser/components/<part>.spec.ts

# Unit tests, typechecks, and static checks
npm run test:unit
npm run typecheck:test
npm run showcase:typecheck
npm run design:check
```

On macOS / Linux / CI with Playwright's bundled Chromium installed, `SIGRID_TEST_BROWSER` can be omitted (or set to `chrome`); it applies to the Chromium project only. On Linux, `npx playwright install-deps webkit` installs WebKit's system libraries. `playwright.config.ts` automatically builds the showcase (`npm run showcase:build`) and serves it on `http://127.0.0.1:5182` (`--strictPort`), so avoid running two Playwright commands concurrently in the same checkout.

### In CI

`.github/workflows/ci.yml` runs the browser suite in each engine in four parts, on eight machines at once
(`--project=<engine> --shard=<n>/4`, two workers each), beside a job for the design check, the typechecks and the unit
tests. A failed part keeps its traces in the artifact `browser-test-results-<engine>-<n>`. WebKit runs the same
scenarios about a third slower, so its project gives a test 60 s instead of 30. Recording a trace of every test makes
the suite about 20% slower, but without it two runs in two lost a key or measured a popup too early (the pitfalls
below): the time it saves is not worth a red run. A spec that passes only under that load is a race all the same; fix
it as the pitfalls say.

**For long work, start on several machines (the owner's rule of 2026-12-24).** Nobody should have to ask for it:

1. While you work, run only the specs of the parts you change on your own machine.
2. As soon as the first group of changes passes the typechecks, commit it and open a draft pull request to `develop`.
   Its eight browser jobs run the full suite in both engines at the same time, so do not run the full suite locally too.
3. Split work that does not share files between separate machines or sessions, one branch each. Several agents on one
   machine share its cores, and their browser tests slow each other down.
4. Push in groups: a new push stops the run of the commit it replaces.

### Known Browser & CSS Pitfalls (Use These Patterns)

- **A key pressed in the frame after an overlay or a move shows is lost**: Playwright presses a key in the same frame a click returns, which no person does. `openBench` therefore paces the page: `page.keyboard.press`, `down` and `type` and `page.mouse.down` and `click` each wait two frames first. A spec that opens its page another way, or sends a key through a locator (`locator.press`), is not paced. Where two frames are not what the key needs, wait for the thing itself. Escape on a dialog or popover: `escapeLayer(page, overlay)` (visible and focused is not enough, the dismiss listener comes a frame later). Arrows on a dialog that handles them (`Lightbox`): `await expect(heading).toBeFocused()`. Space or Enter after an arrow in a roving group: `await expect(nextItem).toBeFocused()`. A drop after an arrow in a `ReorderList`: wait for the announced place (`'Gamma at 2 of 4'`).
- **Measure a box with `expect.poll` after a state change**: a button that appears or goes (`toHaveCount(0)`) says the state changed, not that the canvas or the popover has been placed. Poll the box (`await expect.poll(async () => (await requireBox(node)).x)…`) or wait for `toBeInViewport({ ratio: 1 })` before a one-shot `boundingBox()`.
- **Pictures under a pointer drag**: Chromium starts a native drag of an `<img>` a few pixels into a mouse drag and cancels the pointer. A part that is dragged across a picture sets `draggable={false}` on it (`ImageComparisonImage`, `Lightbox`).
- **Measuring a second sort or reorder.** For a settled baseline, poll the affected rows until their transforms return to rest. For an interruption, trigger the next action while they move. Finishing every animation in the document hides interruption bugs and can throw on infinite animations.
- **Logical CSS values in Chrome**: Chrome returns `text-align: "end"` (not `"right"` / `"left"`) for Tailwind `text-end`. Assert `toHaveCSS('text-align', 'end')` plus physical text geometry via `document.createRange().selectNodeContents(cell)` when verifying RTL alignment.
- **LightningCSS `:dir(rtl)` lowering**: LightningCSS lowers `:dir(rtl)` into `:lang(ar), :lang(he), …`, which breaks `<html dir="rtl" lang="en">`. In Sigrid stylesheets (`src/styles/theme/*.css`), write RTL rules with `[dir="rtl"]` (and `:not([dir="ltr"] *, [dir="ltr"])` where nested LTR overrides exist).
- **ProseMirror textblock selection vs `Ctrl+A`**: `Ctrl+A` in TipTap/ProseMirror produces an `AllSelection` whose parent is `doc`, not the paragraph textblock. To select within a paragraph (e.g. for `SelectionReview`), use `Home` + `Shift+End`. In a touch context Playwright's WebKit selects nothing on a select-all key: select the text with `locator.selectText()` there.
- **Recharts 3 SVG hit-testing**: for `PieChart` slices or curved SVG paths whose bounding-box center falls in the donut hole, locate a point strictly inside the slice using `SVGPathElement.isPointInFill(svg.createSVGPoint())` before hovering. Take the inside point farthest from the edges: WebKit moves the mouse in whole pixels, which can take a point on the edge out of the slice.
- **Subpixel mobile viewport assertions**: on fractional DPR / touch mobile viewports, use `toBeInViewport({ ratio: 0.99 })` instead of `ratio: 1` when an element sits flush against the viewport edge.
- **Counting what a bench made**: a count kept in a render (a `useState` initializer) also counts a render React set aside and started again, which happens under load and more often in WebKit. Count when the part is committed, in a layout effect, as `showcase/bench/places.tsx` does.
- **Standalone modifier keydowns on `FrameSurface`**: `page.keyboard.press('Control+Shift+K')` dispatches `Control`, then `Shift`, then `K`; `FrameSurface` intentionally forwards standalone modifier keydowns to `onKey` while intercepting the `K` chord via `appKeys`.

### WebKit Pitfalls (the `webkit` project)

A spec runs unchanged in both engines. Where an engine lets a test do less, or answers differently, follow these patterns;
where Sigrid itself behaves differently in WebKit, fix the part. Two parts were fixed so: a tap that chose a short `Dock`
tab also closed it, and Tab from a `RadioGroup` left out the next group, because WebKit takes every radio without a name
for one group.

- **A finger that moves**: Playwright moves a finger through Chromium's own protocol (CDP `Input.dispatchTouchEvent`); in WebKit it can only tap. Put the drag, swipe or pinch in its own `test.step` that starts with `step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)`, and keep the taps and keys of the same part outside it, so they run in both engines.
- **Clipboard**: WebKit knows no `clipboard-write` permission and writes after a click without asking. Use `allowClipboard(context)`, never `grantPermissions(['clipboard-read', 'clipboard-write'])`.
- **`user-select`**: WebKit computes the unprefixed property without inheritance (a child of `select-none` reads `auto`), while it selects the same way. Read `-webkit-user-select`, which both engines report as applied.
- **Font stacks**: WebKit writes a family name without the quotes Chromium puts around it: match `/^"?Instrument Sans"?,/`.
- **Glass and accessibility preferences** — Assert the [same glass](../docs/component-inventory.md) in both projects, even if neither value of `prefers-reduced-transparency` matches. Exercise forced colours in both. Chromium's CDP can also emulate a request for reduced transparency (see `day-strip.spec.ts`).
- **Scroll bars**: headless Chromium hides them; headless WebKit draws classic ones, 12px wide. A layout measured near a container-query width can change by those 12px (read the bar as `offsetWidth - clientWidth`). In RTL WebKit puts the page's bar on the left, where a box can be off by its width from the point that reaches it: when the step is not about the pointer, press a small target with the keys (`locator.press('Enter')`) or send the event to it (`dispatchEvent`).
- **Sandboxed frames**: WebKit reports each refused read of a sandboxed frame's document as a page error, and each event its sandbox keeps from Playwright's own listeners in the frame as blocked script; leave out exactly those messages, in WebKit only. A document whose form is named `querySelectorAll` breaks Playwright's queries in WebKit: read the frame's `srcdoc` through `DOMParser` instead.
- **Escape in `<input type="search">`**: WebKit empties the field on the key identifier `U+001B`, which macOS gives Escape; Playwright's WebKit gives it `Escape`. Empty the field with its button there.
- **Shift+Tab after a mouse click**: WebKit starts sequential navigation from the point the mouse pressed, also once a script focused the same control, so Shift+Tab can stay on the clicked button. Give the focus again (`blur()`, then `focus()`) before a keyboard path that starts from a control clicked earlier.
- **Transitions under reduced motion**: a transition still running when reduced motion turns on runs to its end in WebKit, as CSS Transitions has it. Let a settle end (poll for `transform: none`) before switching.
- **A viewport change** can reach the layout a moment after `setViewportSize` returns: poll a measure that depends on the new width instead of reading it once.
- **Slower runs**: the same scenarios take about a third longer, and the `webkit` project gives each test 60 s. A single test that is long in Chromium too takes a multiple of its project's time, so WebKit keeps its extra room: `test.slow()` gives three times as much (90 s in Chromium, 180 s in WebKit), and a longer test sets `test.setTimeout(test.info().project.timeout * 10)`. A time written in seconds is the same in both engines. Count the room for CI: the three long tests took 1.4 to 2.1 times as long in WebKit as in Chromium on one machine, more than the third of the whole suite, and CI, with two workers, ran one of them up to 1.6 times slower again.
