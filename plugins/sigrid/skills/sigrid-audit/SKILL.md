---
name: sigrid-audit
description: Audit an app's adherence to @acaprino/sigrid principles — OKLCH colour and theme generation, R1 to R14 design rules, scale/layout/RTL hygiene, and the 5 ADHD-first UX flow principles. Use when verifying compliance, running a pre-merge UI check, or auditing an existing Sigrid screen or app.
---

# Audit adherence to Sigrid principles

Verify an app end-to-end against Sigrid's design rules (R1–R14), OKLCH single-seed colour/theme system, and the 5 ADHD-first flow principles. Do not edit code during a read-only audit; if asked to fix, repair root causes rather than silencing rules.

## 1. Run the unified CLI audit

From the folder whose `package.json` depends on `@acaprino/sigrid`, run:

```bash
npx --no sigrid-audit
```

When local dev or a running URL is available, include runtime browser verification (390px and 1440px, light and dark):

```bash
npx --no sigrid-audit --url http://localhost:5173/ --serve "npm run dev"
```

Use `--json` for structured output. `sigrid-audit` runs four automated pillars plus optional browser measurements:

1. **Tokens & surfaces (`sigrid-check`)**: hardcoded hex/rgb/oklch, Tailwind palette classes, off-scale arbitrary sizes, gradients, hand-written blurs (toolkit-owned `Thumbnail` previews, `ThemeDef.material` and opt-in media `Button glass` are allowed), emojis, `own-class`, `command-with-onclick`, and `surface-nesting` (R4).
2. **OKLCH theme & colour system**: verifies every `extendTheme` / `defineTheme` / `colorPalette` seed through Sigrid's real OKLCH engine in both light and dark, flags direct `--color-*` overrides, hand-drawn light/dark switches, and external icon libraries.
3. **Scale, layout & RTL hygiene**: flags off-scale named classes (`rounded-xl`+, `text-3xl`+, `font-bold`, `shadow-xl`+, `blur-*`, `animate-*` — toolkit-owned opt-in `Button morph` is the only allowed busy spinner and stays static under reduced motion), hardcoded viewport heights (`100vh`/`h-screen`/`h-dvh`), physical sides (`pl-`/`mr-`/`left-`/`text-left`), internal `[data-slot=...]` queries, and `data-primary-free` / `data-surface-free` escapes in app code.
4. **ADHD-first flow heuristics**: flags blocking discard modals / `window.confirm()`, overdue/backlog items styled in destructive red, and primary choice groups (`ToggleGroup`, `BottomTabs`, `ToolbarTabs`) exceeding 5 items.
5. **Runtime browser audit (`sigrid-look`)**: computed type scale/weights, spacing grid, radii, inline styles, contrast (4.5:1 / APCA |Lc| ≥ 65), 390px touch targets, horizontal overflow, one primary CTA per region (R3), and surface elevation order (R4).

## 2. Verify OKLCH colour & theme principles

Check `src/look.ts` and the entry file against `node_modules/@acaprino/sigrid/AGENTS.md` («The look of an app»):

- One brand seed hex enters `extendTheme(base, { color, harmony, spot, sidebar, ground })`, `defineTheme(...)`, or standalone `colorPalette({ color, harmony, spot, sidebar, ground })`; never hand-pick shade arrays or override semantic tokens.
- Verify any candidate colour in both light and dark before shipping with `npx --no sigrid-colors '#rrggbb'` (or the showcase's **Colors generator** ⇄ **Theme gallery**).
- Keep the accent for primary actions, selection, active controls, and focus; keep `spot` strictly for "attention now" (due, unread, running); keep user-assigned colours as 8px dots (`Dot`), never fills (R2, R10).
- Wire light/dark/system only through `applyKeptScheme` and `useSchemeCommands` — never draw an in-page scheme switch.

## 3. Verify the 5 ADHD-first flow principles

Inspect the live screens (at 390px first, then wide) and their code for what static tools cannot prove:

Before the five, check two patterns of `docs/patterns.md` that apply R14 and the row rules inside a screen (they are not further principles): «The frame holds still, the content changes» (change the content by filter, sort, search, scroll and completion: nothing outside the content moves, resizes or disappears, and one line always names the part in sight) and «A list read at a glance» (rows of one height, the line under the title in fixed columns, two answers and one mark, one card for each group, the group's heading kept while scrolling). Report a break of either as a finding of its own.

1. **Zero-loss continuity & instant resume**: drafts auto-save instead of asking "Discard changes?", interruptions leave a visible return anchor, and multi-step flows keep prior choices visible alongside the current step (and keep the identifying reference across views).
2. **Capture-first start, ≤5 choices, anticipatory previews & single-step walkthroughs**: starting needs one field and refines later; visible options per group and open `Inspector`/settings panels stay capped at 5 (extras in closed `Disclosure` folds, R13); every empty or completed state names one clear next action (no dead ends). Visual/mode selectors (harmonies, themes, shapes) show compact live previews inside each option before clicking so users know what an option will produce upfront. Tutorials, onboarding, and interactive illustrations present one concept and one stage per viewport (no side-by-side double mockups, open code walls, or "Show all" dumps). Also check live screenshots for quiet Home/Sidebar hygiene (no duplicating sidebar links inside Home cards, `<Count>` only on actionable nav queues per R5, and no permanent underlined `Button variant="link"` outside inline prose).
3. **Unified sensory profile & clean completion**: colour `tone`, `MotionChoice` and `SoundSettings` stay coordinated without hand-played sounds; completing a task feels distinct from an ordinary save; rapid `<Count cue>` bursts coalesce calmly.
4. **Concrete time & non-trapping waits**: show human time anchors ("in 20 min", "tomorrow 9:00") before raw timestamps; skip loading flashes under 300 ms; let long jobs run in the background with progress rather than blocking the screen.
5. **Shame-free flows & focus shield**: never paint overdue counts or backlogs in destructive red; validate fields only after a gesture (blur/submit), not mid-keystroke on first entry; silence non-urgent pings during focus states.

## 4. Report the Adherence Scorecard

Return:

1. The **Adherence Scorecard** table: `Pillar | Status (PASS / WARN / FAIL / SKIPPED) | Findings | Required fix`.
2. Every verified OKLCH seed and its light/dark primary & accent contrast ratios.
3. Exact `file:line` fixes for every automated or manual violation, plus anything that could not be verified (such as browser checks not run on this machine).
