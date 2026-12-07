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

Check the five ADHD-first flow principles in both code and browser: auto-saved drafts (no discard modals) and return anchors, capture-first start with ≤5 visible choices and no empty dead ends, coordinated sensory profile (`tone`, motion, sound) with distinct completion feedback, concrete human time anchors and ≥300 ms loading delay, and shame-free overdue styling with post-gesture validation and focus shielding.

Read the code and look at the screen, at 390px first and then wide, for the rest: the accent where it does not
belong, a navigation row without an icon, the states of a control, the hierarchy of the screen. For a full design
review walk the eight steps of `docs/design-laws.md` and end with its table (severity, law, where, before,
after); a review changes nothing.

## 5. Report

What each command found and what was fixed, what was left and why, and what you could not verify (a command not
run, a screen not seen).
