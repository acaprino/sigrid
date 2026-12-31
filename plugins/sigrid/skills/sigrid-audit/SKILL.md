---
name: sigrid-audit
description: Produce a Sigrid audit scorecard for a React app using @acaprino/sigrid, including source rules, OKLCH contrast, layout, RTL, ADHD flow heuristics and browser coverage. Use for compliance checks and pre-merge reports.
---

# Audit a Sigrid app

Keep an audit read-only unless fixes are requested. Work in the workspace with the dependency and check
configurations. Read the installed `@acaprino/sigrid/AGENTS.md` and its `docs/checks.md` when available.
Use `npm exec --no -- sigrid-audit --help` to confirm the installed options. Review URLs, the configured
`serve` command and backend before opening a page. Skip browser work if it could affect real data.
Use an isolated test environment for any state changes.

For a Sigrid Canvas handoff, use `sigrid-canvas` and see the installed `docs/design-canvas.md` when available. Use frame sizes and
comments to plan browser coverage. Record the measured routes, widths and states separately. A selection
snapshot or Antidraw layout alone cannot establish contrast, target size or keyboard behaviour.

Separate measured failures from judgements under “How to apply the rules” and “Native-First GUI Craft” in the installed
`DESIGN.md`. Review the active type scale, OS-hinted vs unhinted font rendering at 100% (96 DPI), zero negative tracking
`<= 16px`, 14–16px icon stroke crispness (no `non-scaling-stroke` smear or dimmed button icons), pane/sidebar/hairline
definition, heading levels, enlarged text and clipped labels against “Typographic roles and type scales” in
`docs/reference.md`. A theme may change Base weights. Count primary actions by region, with none in menus. Report
96 DPI / `1dppx` visual inspection separately from HiDPI/Retina runs and mark unobserved states explicitly.

Follow “Reading and copying text” in `docs/reference.md`. Where available, `type-leading` measures
tight headings spanning at least three lines. Record the viewport, active scale and failing text.
A clean `clipped-text` result alone says nothing about recovering an ellipsis. Verify the full
value with touch and keyboard. Change the font without resizing the pane and check the Tab order
as the value starts and stops fitting. Repeat the check if the row becomes a link or returns
to plain text. Press the next action once and record any missed press.
Check copyability, numeric stability and visual rank at 200% text. Report manual evidence separately.

## Select one run

Use the installed `docs/checks.md` for the command and report contract. Reuse results that already
cover the same revision and views. Run only the checks needed for the request.

- Sources only — `npm exec --no -- sigrid-audit --json`
- Configured pages on an approved running preview — `npm exec --no -- sigrid-audit --look --no-serve --json`
- Specific running page — `npm exec --no -- sigrid-audit --url http://localhost:5173/ --no-serve --json`

Repeat `--url` for each page. Explicit URLs replace configured pages. `--no-serve` prevents automatic
startup. When the installed CLI lacks that option, inspect configuration first and omit the flag only
when startup is safe. For a requested implementation, use a trusted development command if needed.

## Interpret the evidence

Report disabled rules from `source.coverage.disabled`. On older releases check `source.coverage.checked`
for `own-class`. Identify missing coverage even when the command exits 0. Check `inline-button-row`
in the sources and `row-padding` in the browser when supported. Inspect each changed row at rest, on
hover, keyboard focus, active press and selection where applicable. Verify both edges of the highlight
with a long label and icon. Use “Measure a state after an interaction” in `docs/checks.md` and report
the states actually observed.

For optional details and contextual actions, report the observed task impact. Verify access to
prices, consent, error correction and retry with the fold closed. Test keyboard and touch directly.
Follow “Summaries and secondary actions” in the installed `docs/patterns.md` before recommending a change.
Record the active theme and any local overrides. Verify an Ashfall row with the keyboard and a Meridian
summary with the panel open and closed.

For a suspected part or import mismatch, consult the installed `AGENTS.md` and `docs/screen-rules.md`.
Look up the exact symbol with `sigrid-catalog`. A component can ship under a dedicated entry
such as `/chart` or `/generative`, and an older path may still resolve. Keep any manual recommendation about the
choice of primitive, component, assembly or layout separate from the CLI scorecard.

Read `root`, `files`, `source`, `scorecard`, `themesChecked`, `findings`, `browser` and `manualChecks`.
Confirm the expected files and visible views, including URLs, widths and schemes. Inspect coverage
gaps and known issues. Include measured ratios for each seed. Dynamic values need visual review.
Report R14 as unverified unless you compared shared controls before and after the interaction at
the same viewport. Follow “Measure a state after an interaction” in `docs/checks.md`.
Report R15 from `screen-first` in the source and from `place-blank`, `place-late`, `place-shift` and `place-kept`
in the browser report. Name it unverified when the installed version lacks them, or when `sigrid-look` lists the
places as not checked (no navigation with a current place on the page).

For motion changes, find the named movement in the installed `docs/motion.md`. Report the modes
actually observed. Verify the individual switch, off, Rich, Calm, Minimal and system reduced motion
with the same action. Check the final text, focus and hit targets after repeated input. For navigation,
observe the mark from release to arrival between distant rows in both directions. Report a second
hover tint or a reversal even if the mark lands correctly. A static scan cannot establish this behaviour.

For “Direct manipulation” in the installed `docs/patterns.md`, record the states actually exercised
separately from the score. Check selection after cancellation, slider readouts during a drag and
keyboard focus at the smallest and largest bottom pane heights. Mark unobserved states as untested.

Flag hand-written blurs and spinners in app code. Allow toolkit-managed `Thumbnail` previews,
`ThemeDef.material` and opt-in `Button glass` over media. Only `Button morph` may show a busy
spinner while a promise runs. Verify it stays static under reduced motion.

For `MaterialSurface` shaders such as `node-pulse`, check the still frame with reduced motion and
the fallback when WebGL 2 is unavailable. Follow `docs/motion.md`. Record which states you observed
manually. A static scan cannot establish contrast throughout a moving background.

On older releases such as v0.0.34, a zero exit status can conceal skipped or empty checks.
Report “Feedback and overlays” in `docs/screen-rules.md` as a manual interaction check. A clean static
scan cannot decide whether a task needs a modal. Record whether a passing receipt steals focus, a
failed action stays visible and a cancelled confirmation sends nothing. Use isolated sample data.
For generated UI inspect a partial stream, a completed panel and a failed action using test data.
Check that unrecognized intents are blocked, sensitive confirmation comes from the app and rejected
actions preserve input. Record untested host permissions separately. Never exercise live side effects.

If the combined report lacks view details, use `sigrid-look --json` in a safe preview. Confirm the
HTTP response and visible app independently. Never infer a verified page from a skipped check.

Where applicable, record the states observed beyond the initial scan. Compare an action with a
summary before hover, inspect a partly complete task in forced colours and follow a filtered
destination from sidebar to drawer and back. In an isolated editor, cancel a formatted paste and
check the original selection. See “Actions, progress and navigation” in `docs/screen-rules.md`.

## Report

Report all five entries (`tokens`, `theme-color`, `layout-scale`, `adhd-flows`, `browser-look`)
with their status, counts and proposed fix.
Include the file and line or page, element and affected views when available. Record skipped reasons.
If a usability review is also requested, pass this evidence to `sigrid-review`. Distinguish manual observations from unverified items. If asked to fix
problems, correct the source, retain justified exceptions and rerun the same checks.
