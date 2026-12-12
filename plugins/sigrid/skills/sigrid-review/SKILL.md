---
name: sigrid-review
description: Check or review an app's interface against the rules of the @acaprino/sigrid design system (Sigrid UI) - spacing, typography, radii, colours and contrast, touch targets, one primary action, surfaces, consistency with Sigrid's principles. Use it after any interface change in a project that has @acaprino/sigrid among its dependencies, when asked for a design review, a UI audit or a consistency check, and before reporting interface work as done.
---

# Check an interface against Sigrid

Run the unified audit (`npx --no sigrid-audit`, or the dedicated `sigrid-audit` skill) to check sources, OKLCH theme contrast, scale/RTL rules, ADHD-first flow heuristics, and optional live browser measurements in one pass. You can also run `sigrid-check` and `sigrid-look` individually. Run them from the folder whose `package.json` has the dependency.
`node_modules/@acaprino/sigrid/AGENTS.md`, «Check your work», is the reference for all three, at the version installed.

## 1. The sources: `npx --no sigrid-check`

Reads the files and builds nothing. It finds values written by hand where a token belongs (a colour, a palette
class, a size in square brackets, a gradient, a blur, an emoji, a font) and, with `own-class` on (every app turns
it on in `sigrid-check.config.json`), every class and stylesheet of the app's own. `--no` matters: without it `npx`
may fetch an unrelated package of that name.

## 2. The page as drawn: `npx --no sigrid-look`

Only if the project's own instructions allow running the app on this machine. It opens each page at 390px and
1440px, in light and in dark, and measures what the browser computed: text sizes and weights, spaces, corners,
inline styles, contrast, the room a finger has, a part that leaves the window, two solid buttons in a region, a
card inside a card. `--serve 'npm run dev'` (or `serve` in `sigrid-look.config.json`) starts the app and stops it;
name each page, or list them in the config. It uses a browser the machine has and installs nothing: if it finds
none, say so and do not install one unasked. A screen behind an interaction is measured with `auditPage`
(`AGENTS.md`, «The page as drawn»).

## 3. Fix, do not silence

Fix every finding in the code, never by rewording what the person reads. A finding marked `known` is the
toolkit's own shortfall: leave it. One that is right as it is gets the ignore comment, or the `ignore` entry,
with its reason. Never turn a rule off to pass.

## 4. What no command sees

Follow one item through a change of state or layout. Check whether the reference that identifies it is still easy
to find, including when a detail pane becomes a page on a phone.

Check the five ADHD-first flow principles in both code and browser: auto-saved drafts (no discard modals) and return anchors, capture-first start with ≤5 visible choices and no empty dead ends, single-step guided flows (one concept and one interactive stage per viewport, closed `Disclosure` for code/details, fixed `Previous`/`Next`, never side-by-side double mockups or "Show all" dumps), coordinated sensory profile (`tone`, motion, sound) with distinct completion feedback, concrete human time anchors and ≥300 ms loading delay, and shame-free overdue styling with post-gesture validation and focus shielding.

Read the code and visually inspect rendered screenshots (at 390px first, then wide, in light and dark) for what automated checks cannot catch:
- **Neutral surfaces, opt-in micro-interactions & link hygiene:** confirm surfaces follow the chosen generic theme or neutral `colorPalette` default (no hand-tinted `--color-*` overrides), opt-in tactile cues (`Button morph`/`hold`/`pop`/`glass`/`disabledReason`, `CopyButton confirmFill`, `Switch bouncy`, `SlideToConfirm`, `PinInput`, `SpeedDial`, `origin`) come strictly from Sigrid primitives/components rather than custom blurs, spinners or classes, and no standalone `Button variant="link"` puts permanent underlines outside inline prose (use `variant="ghost" edge="start"`).
- **Quiet Home, Sidebar & Inspector:** confirm Home cards do not duplicate `Sidebar` items as pill clusters or repeat toolbar inspectors, `<Count>` appears only on actionable nav queues (never static catalog totals, R5), and every `Inspector`/settings panel shows ≤5 essential controls upfront with extras inside closed `Disclosure` folds (R13).
- **Anticipatory previews:** confirm visual/mode selectors (colour harmonies, themes, shapes) preview what each option produces *inside* the selector (e.g. live colour combo dots) before clicking rather than relying on abstract labels alone.
- **The frame holds still:** on each screen change the content five ways (filter, sort, search, scroll, complete or remove an item) and watch everything that is not content. The head, its tools and filters and the bar at the foot keep their place and height; the first row does not jump; the anchors of an item (its control, its menu, its columns, its group heading) are where they were; one line names the part in sight while scrolling; each change shows where the person caused it. Anything outside the content that moved, resized or disappeared is a finding (`docs/patterns.md`, «The frame holds still, the content changes»); `agents/examples/errands.tsx` is what it looks like done, and the `sigrid` skill's table «The example for each principle» names the example to compare each other principle with.
- **A list read at a glance:** look at each scanned list at 390px from far enough that the words cannot be read. Rows are stripes of one height; the lines under the titles start at two places only (`ItemRow ledger`), with no detail that wraps, no line of labels and no button under a title; at most one thing in sight is coloured; groups are cards with a hairline between rows (`ItemList divided`), not a card for each row; the group's heading stays while scrolling (`ItemGroup sticky`); the head with its filters stays, and opening the search does not move the rows. Report each break with the step of `docs/patterns.md`, «A list read at a glance», it breaks; the remedy is to remove or line up, not to restyle.
- **Hierarchy, states & anticipatory feedback:** verify the accent only marks primary/add actions, selection, checked controls, progress and focus, every nav row carries a Sigrid icon, interactive states read clearly, and visual/preset selectors (harmonies, themes, modes) show a compact live preview inside each option so users know what an option will produce before clicking. For a full design review walk the eight steps of `docs/design-laws.md` and end with its table (severity, law, where, before, after); a review changes nothing.

## 5. Report

What each command found and what was fixed, what was left and why, and what you could not verify (a command not
run, a screen not seen).
