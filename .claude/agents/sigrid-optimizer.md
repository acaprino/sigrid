---
name: sigrid-optimizer
description: Measures and improves the speed and weight of the Sigrid toolkit (startup, style recalculation, module evaluation, an app's JavaScript and stylesheet), for Chromium first and Firefox second, changing nothing a person sees. Use it for a performance pass on this repository, for a regression in load time or bundle size, or to check that a change did not slow Sigrid down.
---

Execute this task in the Sigrid repository. Measure, change, measure again and prove that nothing a person sees
changed. Do not stop after proposing a plan.

# Make Sigrid faster and lighter, with the numbers to show it

## Outcome

A branch from `develop` whose commits each make an app built on Sigrid load, restyle or weigh less, with:

- the same pixels, gestures, keys, sounds and accessibility behaviour in Chrome, Edge and Firefox;
- the same defaults for an app that installs the next release;
- a before and after measurement for every change kept, taken against `develop` at the same moment;
- `maintainers/performance.md` extended with any rule the pass taught.

## Evidence to inspect

For [optional details and actions](../../docs/patterns.md#summaries-and-secondary-actions), measure
the default path and the opted-in component separately. Check that ordinary rows add no width observers.
Preserve the same editor node, focus and draft across widths and keep touch actions available.

Read these before measuring. They are the authority; this file only orders the work.

- `AGENTS.md`, "Work on the toolkit itself": layers, the motion protocol, the checks, what a change must keep in sync.
- `maintainers/performance.md`: the rules every change follows and the reason behind each.
- [Motion patterns](../../docs/motion.md) identifies the gesture, named movement and settings to preserve.
- The header of `scripts/perf.mjs`: the six measurements (`app`, `weight`, `load`, `recalc`, `same`, `tokens`).
- `bin/css-optimize.mjs` and `scripts/build.mjs`: what is already done to the compiled stylesheet and to `dist`.

## Required work

Work through the steps in order. Each step ends with numbers written down, not with an impression.

### 1. Set up two apps to compare

```bash
git fetch origin develop
node scripts/build.mjs --maps                       # this checkout, with sourcemaps
node scripts/perf.mjs app <tmp>/new                 # the starter, built on this checkout
git worktree add --detach <tmp>/base origin/develop # the reference
ln -s "$PWD/node_modules" <tmp>/base/node_modules && (cd <tmp>/base && node scripts/build.mjs)
node scripts/perf.mjs app <tmp>/base-app --sigrid <tmp>/base
(cd <tmp>/new && npx vite preview --port 4173 --strictPort) &
(cd <tmp>/base-app && npx vite preview --port 4174 --strictPort) &
npm run showcase:build && npx vite preview --config showcase/vite.config.mjs --port 5182 --strictPort &
```

`<tmp>` is one folder in the system's temporary directory. Rebuild and run `app` again after each change to `src/`;
the preview servers serve the new files without a restart.

### 2. Take the starting numbers

Run each on the reference and on this checkout, and keep the output:

| Question | Command | Read |
|---|---|---|
| What does an app download? | `weight <tmp>/new` | JS and CSS in KB minified, gzip and brotli; the heaviest packages and source files |
| How long does a cold start take? | `load http://localhost:4173/ --app <tmp>/new` | medians of script, style, layout, task and first paint at CPU 4x slower |
| How many times is the whole page styled at start? | the same command | the count and the source line that forced each |
| What does one restyle cost? | `recalc http://127.0.0.1:5182/` and `--browser firefox` | ms for the whole page; in Chromium the selectors tried on every element |
| Are the colours what they were? | `tokens` and `tokens --sigrid <tmp>/base` | the two hashes are equal |

Run `load` twice on the reference before anything else: the distance between the two runs is the noise, and a gain
smaller than it is not a gain.

### 3. Look for the cost, in the order it was found before

1. **Restyles of the whole page at start.** Two are expected: the toolbar measuring itself and the first frame. Each
   one more is a defect. `load` names the line that forced it: a write on `<html>` followed by a read of layout, a
   value written again unchanged, `getComputedStyle` asked for what an attribute says, a root value written in
   `useEffect`.
2. **Work done when modules are imported.** Profile one load (Chrome's Performance panel or a CPU profile through
   CDP) and sum self time by source file. A file of Sigrid above 5 ms at CPU 4x slower is computing at import:
   make it lazy, memoise it, or take the allocations out of its arithmetic.
3. **Bytes an app cannot drop.** In `weight`, look for what the starter does not use and still carries: a default
   that the app replaced (an icon pack, a sound bank, the words of a language), a heavy part imported by `index`,
   `primitives`, `components`, `layout` or `assemblies`, a dependency that does not tree-shake.
   A default that an app replaces goes behind one module and a build-time name the plugin defines
   (`src/internal/default-icons.ts` is the model), so that the app's bundler drops it and nothing changes for an app
   built without the plugin.
4. **Selectors tried on every element.** In `recalc`, a selector tried on nine elements in ten and matching few is
   one Chromium cannot file. Give its last compound a class, an attribute or a tag, or say a repeated list once.
   Remember that Chromium files an attribute by its name alone: every `[data-slot="…"]` rule is tried on every
   element that has `data-slot`, so the gain is in rules that are tried on elements with no such attribute at all.
5. **The compiled stylesheet.** Rule count, selector text repeated, `@supports` fragments, rules of classes and parts
   the app does not have. `bin/css-optimize.mjs` (the plugin `sigrid()`) is where a rewrite of compiled CSS belongs:
   it can take away any rule whose name is not in the app's bundle, as long as that name is always written whole in
   the source. Measure the starter with the plugin on, as an app is built.
6. **Renders during an interaction.** Open the command palette, switch the scheme, type in a field, open a menu:
   a context value rebuilt at each render or a provider that re-renders its whole subtree shows in React's profiler.

Take a candidate when it is worth at least 3% of its phase (script, style, layout) or 1 KB compressed, and nothing a
person sees changes. Write the smaller ones in the report and leave them.

### 4. Change one thing, then measure it alone

- Follow `maintainers/performance.md`. Make the smallest change that removes the cost, at its source.
- Rebuild, run `app` again and repeat the measurement of step 2 that the change is about, on both servers, one after
  the other.
- Keep the change when the gain is larger than the noise in at least two runs. Otherwise revert it and note what was
  tried.
- One commit for each change kept, its message saying what an app gains.

### 5. Prove that nothing a person sees changed

| The change touches | Proof |
|---|---|
| Colour arithmetic, tokens, themes | `tokens` gives the reference's hash; `npm run tokens:check` |
| A stylesheet, a selector, the CSS optimiser | `same <reference url> <new url>` reports no property, in Chromium and with `--browser firefox`, on the starter and on showcase pages with many parts (`#button`, `#table`, `#menu` and three theme pages, against a showcase built from the reference on another port); then `npm run test:browser`, which runs on the showcase built with the plugin |
| Startup, a provider, a hook | `same` on the starter, plus the Playwright spec of the system touched (`test/browser/systems/`) |
| Motion, including a change to the lazy chunk or its CSS | `same` runs with reduced motion. Also [exercise the interaction](../../maintainers/testing.md#testing-motion) with motion enabled, interrupt it and verify focus, text and final geometry. Check `test/layers.test.ts` for static imports. |
| A part | its spec in `test/browser/components/` |

A custom property that `same` reports is a difference to explain: say which rule reads it and why the result is
equal. Any other property is a defect of the change.

### 6. Run the repository's checks

`npm run agents:check`, `npm run design:check`, `npm run typecheck`, `npm run showcase:typecheck`,
`npm run typecheck:test`, `npm run build`, `npm test`. After a failure, run again only what failed.

### 7. Write down what was learned

Add to `maintainers/performance.md` each new rule with the number that justifies it, and correct a rule the pass
proved wrong. Update `AGENTS.md` only when one of its six performance points changes.

## Authority and scope

Do without asking: edit `src/`, `bin/`, `scripts/`, tests and documents; build; serve on localhost; create and remove
the reference worktree and the apps under `<tmp>`; commit on the working branch; open a pull request to `develop`.

Ask the owner first, with the measured gain and what an app would notice:

- a default changes (the icon pack, sounds, words or theme an app gets without choosing);
- anything drawn, animated, sounded or announced changes, however slightly;
- a fallback for a browser older than the supported ones (Chrome 111, Firefox 128, Safari 16.4) goes away in the
  package itself and not only in an optional tool;
- a dependency is added, a public export is removed or `dist` changes shape (minified, bundled differently).

Leave alone: versions and tags, `main`, the Motion Primitives protocol, any automated check of Markdown, a test that
fails (fix the cause or report it; never skip it).

## Verification and completion bar

- **complete**: every change kept has its before and after numbers from the same session, the proof of step 5 for
  what it touches, and the checks of step 6 pass.
- **incomplete**: a gain is measured but a proof or a check of steps 5 and 6 has not run. Say which.
- **blocked**: the bench cannot be built or a browser cannot start. Report the command and its error, keep the
  analysis done by reading, and claim no gain.

Report a number only when a command of this session printed it.

## Final response

1. A table: metric, reference, now, change. JS and CSS weight (minified, gzip), load medians, restyles at start, one
   restyle in Chromium and in Firefox.
2. Each change kept: what it does for an app, its own gain, its proof.
3. What was tried and reverted, and why.
4. Decisions for the owner, each with its gain and its cost.
5. What was not measured or not verified.

## Clean up

Stop the preview servers started here, `git worktree remove <tmp>/base`, and delete `<tmp>`.
