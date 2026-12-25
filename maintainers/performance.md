# Performance rules for Sigrid's code

Sigrid is tuned for Chromium (Chrome, Edge and the Tauri webview on Windows) and stays correct and fast in Firefox.
These rules come from measuring the starter and the showcase in December 2026. Follow them in every change to `src/`,
`bin/` and `scripts/`. Each rule names what it costs to break it, so that a later change can be weighed against it.

A rule here never trades away the look, a gesture or an accessibility behaviour. When a faster form would change what a
person sees or what an app that uses Sigrid gets by default, the owner decides.

## Style the page once as an app starts

A full style recalculation of a Sigrid page costs 10 to 13 ms in Chromium (about 20 µs for each element), and four times
that on a slow computer. The starter used to pay for five of them before its first frame. It now pays for two: the
toolbar measuring itself and the frame.

- **Write on the root only what changed.** A custom property, an attribute or a class set on `<html>` or `<body>`
  invalidates the style of every element. In Chromium 159 a custom property, an attribute or a class written again
  unchanged restyled nothing, but Firefox was not measured: compare before writing all the same
  (`root.style.getPropertyValue(name) !== value`), and remove a property instead of writing its default when the
  stylesheet already has a fallback (`var(--toasts-room, 0px)`).
- **Give the root the value a library is about to write.** The scroll lock of a modal layer writes `--scrollbar-width`
  on `<html>`, which nothing of Sigrid reads. `:root` already says `0px` ([base.css](../src/styles/theme/base.css)),
  so where scrollbars take no room the write changes nothing: opening a `Dialog` over 400 rows restyles the page once
  and not twice, and its style time halves.
- **Read first, write after.** In one function, take every measure (`offsetTop`, `innerHeight`,
  `getBoundingClientRect`, `getComputedStyle`) before the first write. A read after a write makes the browser style and
  lay out the page at once, and the next write does it again.
- **Put root values in place before layout effects.** What the first layout depends on (`--app-height`, the scheme, the
  theme) is written in `useInsertionEffect` or before React renders (`applyKeptScheme`), never in `useEffect`: a write
  after the first paint styles the whole page a second time.
- **Do not ask the style engine what the document already says.** `getComputedStyle(el).direction` forces a
  recalculation to answer what `dir` on an ancestor says. Read the attribute, keep the answer, and watch the element that
  can change it with one `MutationObserver` and an `attributeFilter` (`src/internal/direction.tsx`,
  `writtenDirection` in `src/internal/portal.tsx`). Fall back to the computed style only where the attribute cannot
  answer (`dir="auto"`, another document).
- **Make a function that applies a look do nothing the second time.** `applyTheme`, `applyOption` and their kin are
  called again by renders, effects and commands. They compare what they are about to put on the element with what is
  there, and hold transitions only when a colour, the scheme or the theme really changes.
- **Do not add a third forced layout.** A part that must measure itself at mount (`Toolbar`) is the exception and says
  why in a comment. A new part waits for `ResizeObserver` or `useElementSize`, which answer after layout without forcing
  one.

## Do no work when a module is imported

Evaluating the starter's modules takes about 210 ms at four times CPU slowdown. Whatever a module computes at its top
level is paid by every app, also by one that never uses the result.

- Compute a table the first time it is asked for, not when the file is imported, unless it is a few typed-array writes.
- Keep a pure function of a few numbers behind a small `Map` when the same arguments come back (`springEasing` in
  `src/internal/motion-registry.ts`). Give the map a ceiling.
- In arithmetic that runs thousands of times (`src/theme-engine.ts` runs for every token of a theme), pass numbers and
  return numbers. No array or object for each call, no `sort` to order two values, no `Math.pow` on a value that is one
  of 256 bytes: look it up in a `Float64Array`.
- A change to the colour arithmetic leaves every token of every theme as it was. Compare all built-in themes in both
  schemes before and after; `npm run tokens:check` and `test/contrast.test.ts` are the least of it.

## Leave the build mode to the app

- A check that helps while developing (`dev-warn`, the primary action registry, the surface checks) stands behind
  `process.env.NODE_ENV !== 'production'`, read inside `try`/`catch` so that a page with no bundler still runs.
- `scripts/build.mjs` keeps that expression as it is written (`define`). Never let the build bake a mode into `dist`:
  the app's bundler puts its own there and removes the checks from a production build.
- `dist` is not minified. An app's bundler minifies it with the rest of the app, and readable code in `node_modules`
  is worth more than the bytes of the tarball.

## Write selectors Chromium can file

Chromium files each rule by the last compound of its selector: by id, else by class, else by attribute, else by tag. A
rule it cannot file is tried against every element at every recalculation. In the showcase, 233 selectors of that kind
were two thirds of the time spent matching, and taking them out cut a full recalculation from 10.3 ms to 4.9 ms.
Firefox files these rules well either way, so nothing is lost there.

- An attribute is filed by its name alone. Every `[data-slot="…"]` rule is tried on every element that has a
  `data-slot`, two elements in three on a Sigrid page, whatever the value. So a rule for a part costs something on
  every page, also where the part is absent: this is why an app's build takes away the rules of the parts it does not
  have (below), and why moving a rule from "every element" to "every element with `data-slot`" wins a third, not all.
- The last compound of a selector carries a class, an attribute or a tag **outside** any list. `[data-tint]:is(…)` is
  filed; `:is([data-tint="toned"], [data-slot="badge"], …)` alone is not.
- A list with one argument is looked through (`:where(.card)` is filed by `.card`). A list with several is not: write
  the selector once for each argument (`:where(.a), :where(.b)`) when no common class or attribute exists.
- `*`, `:root` joined to others in a list (`:where(:root, :host, [data-scheme])`), and a lone pseudo-class
  (`:focus-visible`, `:not(…)`) are tried everywhere. Give them a subject.
- Say a long list once. A rule that Tailwind splits (below) repeats its whole selector in each piece: the tint rule
  was written 25 times, 1 KB each. Name the set with one attribute or class and select that.
- Keep the declarations that use `color-mix()` together and apart from the others. Tailwind wraps each of them in
  `@supports (color: color-mix(in lab, red, red))` after a flat fallback, and a rule that mixes them with other
  declarations comes out in pieces. Every browser Sigrid supports has `color-mix()`, so `bin/css-optimize.mjs` removes
  the fallback from the compiled stylesheet (`dist/styles.css` and an app's own): 14% of its bytes and a fifth of the
  time of a restyle in Chromium, because each piece was a rule to try.
- A token on `:root` that changes while the app runs (`--bottom-bar-room`, `--app-height`) restyles the page each time.
  Put a value that only one region reads on that region.

## Keep what an app does not use out of its bundle

The starter's JavaScript is 335 KB compressed and its stylesheet 70 KB. An app's bundler drops the code it does not
import; it cannot drop what Sigrid imports for it.

- **A class and a `data-slot` are written whole.** `sigrid()` (`bin/css-optimize.mjs`, `@acaprino/sigrid/vite`)
  keeps in an app's stylesheet the rules whose class or slot name is in the app's bundled JavaScript, and removes the
  others: 34% of the starter's stylesheet, and a third of the time Chromium takes to restyle it. A name put together
  at run time (`` `schedule-${view}` ``, `slot + '-body'`) is not in the bundle and its rules would go. Write each name
  as a literal, in a map if it depends on a value (`test/css-optimize.test.ts` refuses a composed `data-slot`).
- **The default icon pack goes through `src/internal/default-icons.ts`.** An app that mounts its own pack is built
  without Dreamdiver (16 KB compressed) because nothing else imports it statically. A new default that weighs takes
  the same road: one module, one build-time name the plugin can define, and an error that says what to mount.

- No part imports another level's heavy code for a default that the app may replace. A default that weighs (an icon
  pack, a sound bank, a language's words) is reached through the provider or loaded when first needed.
- A heavy optional part has an entry of its own (`/table`, `/chart`, `/motion`, …) and is never imported by `index`,
  `primitives`, `components`, `layout` or `assemblies`. `motion` stays in its lazy chunk (`test/layers.test.ts`).
- Nothing at the top level of a module has an effect: no registration, no listener, no write to the DOM. A constant
  built by a call carries `/* @__PURE__ */`. `"sideEffects"` in `package.json` names the stylesheets and nothing else.
- **A property read at the top level counts as an effect.** `export const X = ITALIAN_WORDS.motionChoice` kept the whole
  Italian pack (40 KB, 15 KB compressed) in every app that imported anything from `/assemblies`. Read it in a call
  marked pure: `/* @__PURE__ */ (() => ITALIAN_WORDS.motionChoice)()`. The same holds for a read in a template string
  inside a pack, which esbuild keeps where the bundler of Vite does not.
- Check individual imports after building the package. [The build](../scripts/build.mjs) bundles `GraphLegend` and
  `MotionDialogClose` separately and checks that the graph and animation engines stay out of their initial JavaScript.
  Keep the graph's shared line styles independent of the canvas. The [native dialog controls](../src/components/motion/dialog-parts.tsx)
  share the dialog context without importing the engine. Keep their direct re-exports in the build aligned with
  [the motion entry](../src/motion.ts). Check the shared JavaScript chunks too, stopping at dynamic imports.
  The build also checks that `useCommand` alone brings neither the Italian words nor the sound bank, that
  `applyKeptScheme`, which shares a chunk with those words, leaves them out too, and that `applyTheme` alone does not
  bring the list of the theme's variables, which costs the computing of a theme.
- Add no dependency for a few lines, and none that is not tree-shakeable. Look at what the starter's bundle gains
  before and after.
- Utilities compiled into an app's stylesheet come from every class Sigrid's source names. Do not write a class in a
  part for a state no prop can reach.

## Keep motion work local

Follow the [Motion Primitives + Sigrid shell protocol](../docs/motion.md). Use the existing named movement
for the interaction and keep its timing in the [registry](../src/internal/motion-registry.ts).

- In [core code](../src/internal/motion.ts), `useMotionAllowed` checks the local or inherited preference and
  system reduced motion without loading Motion. Use `useMotion` for the lazy renderer or `useMotionState` for
  both results with one subscription. Check the named movement as well.
- Keep standalone primitives in `@acaprino/sigrid/motion`. Use the [shared shell](../src/components/motion/shell.tsx)
  and gate work on `useMotionBridge`'s `plays` value. A disabled movement must leave no delay or pending cleanup.
- Share motion state across a list. [Tree](../src/components/tree.tsx) mounts a spring on the pressed branch
  only. The shared [reveal rules](../src/styles/theme/motion.css) limit follow-through to six direct children.
  Keep keyboard navigation immediate and avoid timing work for every row.
- Keep live updates local to the value that changed. In [ToolCallCard](../src/components/tool-call-card.tsx)
  only the duration label updates. Schedule its next tick when the [displayed unit](../src/internal/tool-call-model.ts)
  changes and read the exact elapsed time on completion. Cancel obsolete playback and detach observers and listeners
  when their target disappears.

- **Do not ease a size that the page is laid out by.** A transition of `width` or `height` on a region lays out and
  paints everything beside it at each frame. The sidebar of a frame eased its width for 190 ms: with 400 rows beside it
  each frame cost 20 to 25 ms, and 10 frames of 36 were drawn with the CPU slowed four times. Give the region its new
  size at once and move what is beside it with `translate`, which the compositor draws
  ([sidebar-slide.ts](../src/internal/sidebar-slide.ts)): one layout, 27 frames of 36. Read the size it starts from
  with a `ResizeObserver`, not with a forced layout.
- **Write a custom property on the element that reads it.** `--sidebar-width` was written on the frame's root for one
  cell of the title row to read, and each shrink, widen and step of a resize styled every element of the app again
  (4,000 elements, 40 ms). A property the element itself reads is also registered with `inherits: false`
  (`--sidebar-slide-room`), so that writing it does not style what the element holds. On `<html>` the registration
  does not help: there each new value restyled the whole page 12 times of 12, registered or not, and on the frame's
  root 0 times of 12 once registered (Chromium 159, 2,000 elements).

## Keep a render where the change is

- **Give a context the same value while nothing changed.** A provider that makes its value anew at each render renders
  every part that reads it, however far down and whatever `memo` stands between. Ark's `LocaleProvider` does, and every
  Ark part reads it: each render of the frame (the sidebar shrinking, a resize) rendered every checkbox, menu and
  tooltip of the page, 16,000 components for 800 rows and 600 ms of script. Keep the value with `useMemo`, and render a
  library's provider only when what it is given changes (`ArkLocale` in
  [direction.tsx](../src/internal/direction.tsx), `test/writing-direction.test.tsx`).

## Measure before and after

`scripts/perf.mjs` holds the measurements (`app`, `weight`, `load`, `recalc`, `same`, `tokens`; its header says what
each prints). The agent `.claude/agents/sigrid-optimizer.md` is the whole pass written step by step: the bench, the
starting numbers, where to look, how to prove that nothing visible changed, and what to report. Run it, or follow it
by hand, whenever Sigrid's speed or weight is the subject.

- Measure the built starter (`agents/starter`, `vite build`, `vite preview`), not the development server, and the
  showcase for a page with many parts.
- Compare with a second checkout of `develop` built and served at the same moment: a timing taken ten minutes later on
  the same computer differs by more than most changes win.
- Slow the CPU four times (`Emulation.setCPUThrottlingRate`), run at least nine times and take the median of script,
  style, layout and task time. Count the full-document recalculations in a trace: the count does not drift.
- Read the metrics after the first paint. `load` waits for it and says `not painted` when none comes. Until 2026-12-24 it
  stopped 600 ms after the load event, before the starter had drawn, so do not compare its numbers with older reports.
- Read a bundle by source file through the sourcemaps, not by chunk. A chunk's size says that something grew, not what.
- Check Firefox as well as Chromium for every change to a stylesheet or to a selector: the same computed styles on the
  same page in both.
- `same` requests reduced motion. For a change that affects an interaction, also [test the movement](testing.md#testing-motion)
  with motion enabled.
- Write the numbers in the pull request, with what was not measured.
