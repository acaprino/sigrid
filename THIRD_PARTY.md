# Third-party code in `@acaprino/sigrid`

The [component provenance register](docs/component-provenance.md) links the original items to their Sigrid
implementations and records design influences and historical replacements.

`@acaprino/sigrid` is the design system shared by the owner's apps: theme engine, tokens, primitives and motion. The
behaviour of the components rests on a headless library, the form comes from Park UI's recipes, the motion takes its
durations and curves from Fluent 2's tokens, the motion code and the rest of the look are ours, on top of SmoothUI pieces copied into the package and adapted. An app's product components (in the
app's own package, with its own `THIRD_PARTY.md`) are not listed here.

- **Stringers** supplies reference metadata for the showcase. The [web style index](https://stringers.io/styles/index.tsv)
  was consulted on 2026-12-14. The [repository](https://github.com/komako-workshop/stringers/tree/00db918e6065574dca19ae48a9d73e42f53c8655)
  and hosted index are separate sources. The lookup contains classification fields and colour values only.
  Original card copy, screenshots, application source and third-party shaders are excluded from this integration.
- **Ark UI** (`@ark-ui/react`, npm dependency) is the single base for behaviour: state, keyboard, focus, ARIA across
  all primitives and interactive components (dialog, sheet/drawer, select, popover, menu, tooltip, checkbox, radio group,
  toggle group, field, collapsible, notices, date field and calendar, labels field, upload zone, combobox, slider,
  switch, tabs, tree, avatar, plus the re-exported collapsible, field and popover primitives). `Toolbar` uses native
  WAI-ARIA roving tabindex. `@base-ui/react` has been removed.
- **Park UI** for the form (2026-11-19, the owner's choice: Park's native look, not compact): sizes, variants, states,
  corner levels and elevation follow Park's recipes, translated by hand to Tailwind classes. Park itself is Panda CSS
  only and is **not installed**. Colors stay the theme engine's, never Park's palettes.
- **SmoothUI** is the source of the adapted `Empty` and the notice face of `Toasts`. `Toasts` also follows Park's
  toast recipe and carries both headers. The current motion implementation is Sigrid's. The Unlumen UI adaptations
  were removed in the 2026-11-20 rewrite.

## Todoist design reference

Andante adapts numerical colour and radius values from Doist’s
[`@todoist/product-libraries-tokens` 3.0.0](https://cdn.jsdelivr.net/npm/@todoist/product-libraries-tokens@3.0.0/package.json) (MIT).
The system font stack in [`@doist/reactist` 37.4.0](https://cdn.jsdelivr.net/npm/@doist/reactist@37.4.0/package.json)
(MIT) served as a typography reference. Neither package is a dependency. Sigrid ships its own styles and components.

## Stringers showcase reference

The showcase cites the [Stringers repository](https://github.com/komako-workshop/stringers/tree/c43a644a4865fd52ee4da3d54de94d18b4e6ad80) and links to the original studies. Its repository code is MIT. Stringers retains its hosted teardowns and datasets. The reconstructions use original Sigrid code and sample content.

## Kokonut UI design reference

The [Kokonut UI repository at c167324](https://github.com/kokonut-labs/kokonutui/tree/c167324402ed74ef644d2bd66530a9c38ea744e6/components/kokonutui)
supplies the AI Model Selector and Context Meter, AI Inline Citations and Sources, AI Conversation Branches,
AI Token Alternatives, AI Diff Review and AI Redact interactions adapted for Sigrid. The
[provenance register](docs/component-provenance.md#code-and-assets-adapted-into-sigrid) lists the exact versions
and implementation files. The same MIT notice below applies.

Sigrid’s `WidgetGrid` adapts Kokonut UI’s [Widget Grid 3.0.0 (CD-05)](https://kokonutui.com/docs/cards/bento-grid) ([registry source](https://kokonutui.com/r/bento-grid.json)) by Dorian Baffier: the 120 Hz spring physics engine (`GridEngine`), 3D lift and velocity-driven tilt, distance-staggered FLIP reflow, long-press lift, live 2-to-6 column corner resize, cutting-mat slot dots, spotlight dimming, size cross-fade and keyboard navigation. Sigrid supplies its theme tokens, icons, focus rings, RTL gestures, motion preferences and localized words. See the [component provenance register](docs/component-provenance.md#component-inspiration-recorded-in-design-decisions).

The [Avatar Picker 2.0.0 registry source](https://kokonutui.com/r/avatar-picker.json) by Dorian Baffier supplies the seeded SVG portraits, morphing and coin gestures in Sigrid’s avatar picker. The [Action Search Bar 2.0.0 registry source](https://kokonutui.com/r/action-search-bar.json) supplies the fuzzy subsequence scoring, nested command pages, recent section, in-row async confirmation and keyboard hints footer adapted into Sigrid’s `CommandPalette`. The [Now Playing 2.0.0 (`liquid-glass-card`) registry source](https://kokonutui.com/r/liquid-glass-card.json) supplies the spinning scrubbable vinyl physics, geometric label art, pivoting tonearm, value-noise level bars, odometer time roll and rubber-band scrubber adapted into Sigrid’s `TurntablePlayer`. The [AI Voice 2.1.0 (`ai-voice`) registry source](https://kokonutui.com/r/ai-voice.json) supplies the stationary morphing capture button, scrolling live waveform, voice-reactive halo, condensed review waveform with playhead sweep, and discard/send flow adapted into Sigrid’s `VoiceRecorder`. Sigrid adapts the controls, native audio recording and playback, interactive seeking, responsive mobile layout, tokens, motion preferences and text. The upstream licence follows.

```text
MIT License

Copyright (c) 2025 kokonutUI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## affectUI design reference

Sigrid's `ChangeSummary`, `DecisionInbox`, `ToolCallCard` and `ToolCallGroup` adapt the open-source MIT components (`components/change-summary-clean.tsx`, `components/decision-inbox-clean.tsx` and `components/tool-call-card-clean.tsx`) from [affectUI](https://github.com/flohoeller/affectui) at commit `93031a4ba1350b3e498eb150da89b5e96a98cfbc`. Sigrid supplies its own theme tokens, non-looping state indicators, icons across all packs, R3/R4-compliant controls, RTL layout, forced-colors rules and English/Italian words. `AgentTrail`, `AgentHandoff` and `TraceWaterfall` draw interaction inspiration from affectUI's public reference documentation without reading Pro source code. See the [component provenance register](docs/component-provenance.md).

```text
MIT License

Copyright (c) 2026 Florian Höller (adfects)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Motion Primitives design reference

`ColorFan` in `src/components/color-fan.tsx` uses the same MIT-licensed Carousel pattern for the angular
drag and spring release in `src/internal/motion-primitives.tsx` (`settleColorFan`).

Sigrid's tree-shakeable `@acaprino/sigrid/motion` subpath (`src/motion.ts` and `src/components/motion/*.tsx`) and lazy-loaded motion core (`src/internal/motion-primitives.tsx`, wired through `src/internal/motion-impl.tsx` and `src/internal/motion-registry.ts`) adapt all 33 core components from [Motion Primitives](https://github.com/ibelick/motion-primitives/tree/120f64f6ca60348e251f929e9c81f11ccbe45eda/components/core) at commit `120f64f6ca60348e251f929e9c81f11ccbe45eda`. Sigrid wraps every component inside its own `MotionProvider` / `MotionChoice` configurability shell, keeps core entries at zero added cost with zero new npm dependencies (replacing `react-use-measure` with native `ResizeObserver` and `lucide-react` with Sigrid `<Icon>`), eliminates global document pointer leaks, and enforces `prefers-reduced-motion`, touch gating, forced-colors, RTL direction and Sigrid theme tokens. See the [component provenance register](docs/component-provenance.md#code-and-assets-adapted-into-sigrid).

```text
MIT License

Copyright (c) 2024 ibelick

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Apache ECharts design reference

Sigrid's statistical charts draw on [Apache ECharts](https://echarts.apache.org/en/index.html) for the
[axis pointer](https://echarts.apache.org/handbook/en/concepts/axis/) and
[labeled reference lines](https://echarts.apache.org/examples/en/editor.html?c=line-markline).
Sigrid implements these interactions and marks with Recharts and its own theme tokens.

## Ark UI

- Project: Ark UI, https://ark-ui.com (repository https://github.com/chakra-ui/ark), on the Zag.js state machines
- Package: **`@ark-ui/react` 5.39.3**, an npm dependency pinned to the exact version (not copied into the package); the
  same version as the app whose primitives were the model for these
- License: **MIT** (Copyright (c) 2024 Chakra UI)
- With it comes **`@internationalized/date` 3.12.4** (Adobe, **Apache-2.0**), which Ark's date picker is built on and
  the date field imports directly for its values; pinned to the version Ark itself depends on, so only one copy is
  bundled
- Only files under `src/` import `@ark-ui/*`; neither an app's product package nor the app does (each app checks this
  on its side). Ark's parts are styled here with Tailwind classes and the theme tokens, through their
  `data-scope`/`data-part` and state attributes. Nothing of Ark animates by itself: what moves does so only with
  `animated`, through `src/internal/motion-impl.tsx`.

| File | Ark UI component | Import |
|---|---|---|
| `src/components/Toasts.tsx` | `toast` | `@ark-ui/react/toast` |
| `src/primitives/switch.tsx` | `switch` | `@ark-ui/react/switch` |
| `src/primitives/slider.tsx` | `slider` | `@ark-ui/react/slider` |
| `src/primitives/avatar.tsx` | `avatar` | `@ark-ui/react/avatar` |
| `src/primitives/combobox.tsx` | `combobox` | `@ark-ui/react/combobox` |
| `src/layout/menubar.tsx` | `menu` | `@ark-ui/react/menu` |
| `src/primitives/tabs.tsx` | `tabs` | `@ark-ui/react/tabs` |
| `src/components/calendar.tsx` | `date-picker` | `@ark-ui/react/date-picker` |
| `src/components/DateField.tsx` | `date-picker` | `@ark-ui/react/date-picker` |
| `src/components/ChipsInput.tsx` | `tags-input` | `@ark-ui/react/tags-input` |
| `src/assemblies/Attachments.tsx` | `file-upload` | `@ark-ui/react/file-upload` |
| `src/components/file-drop.tsx` | `file-upload` | `@ark-ui/react/file-upload` |
| `src/components/tree.tsx` | `tree-view` | `@ark-ui/react/tree-view` |
| `src/primitives/pin-input.tsx` | `pin-input` | `@ark-ui/react/pin-input` |
| `src/primitives/button.tsx` | `factory` | `@ark-ui/react/factory` |
| `src/primitives/badge.tsx` | `factory` | `@ark-ui/react/factory` |
| `src/primitives/input.tsx` | `field` | `@ark-ui/react/field` |
| `src/primitives/textarea.tsx` | `field` | `@ark-ui/react/field` |
| `src/components/input-group.tsx` | `field` | `@ark-ui/react/field` |
| `src/primitives/checkbox.tsx` | `checkbox` | `@ark-ui/react/checkbox` |
| `src/primitives/radio-group.tsx` | `radio-group` | `@ark-ui/react/radio-group` |
| `src/primitives/toggle-group.tsx` | `toggle-group` | `@ark-ui/react/toggle-group` |
| `src/components/disclosure.tsx` | `collapsible` | `@ark-ui/react/collapsible` |
| `src/primitives/headless.ts` | `collapsible` | `@ark-ui/react/collapsible` |
| `src/primitives/headless.ts` | `field` | `@ark-ui/react/field` |
| `src/primitives/headless.ts` | `popover` | `@ark-ui/react/popover` |
| `src/internal/portal.tsx` | `portal` | `@ark-ui/react/portal` |
| `src/internal/direction.tsx` | `locale` | `@ark-ui/react/locale` |
| `src/primitives/tooltip.tsx` | `tooltip` | `@ark-ui/react/tooltip` |
| `src/primitives/tooltip.tsx` | `factory` | `@ark-ui/react/factory` |
| `src/primitives/popover.tsx` | `popover` | `@ark-ui/react/popover` |
| `src/primitives/dropdown-menu.tsx` | `menu` | `@ark-ui/react/menu` |
| `src/primitives/select.tsx` | `select` | `@ark-ui/react/select` |
| `src/primitives/dialog.tsx` | `dialog` | `@ark-ui/react/dialog` |
| `src/primitives/sheet.tsx` | `drawer` | `@ark-ui/react/drawer` |

Notes:
- `Toasts.tsx`: Ark's toaster store, its `Toaster` region and one toast machine per notice (timer, the phase in which a
  leaving notice stays in the DOM). The list stays the caller's (`items`); the column (at most three, the newest at the
  bottom, the oldest pushed out from the top) is laid out here, because Ark's `max` keeps a new notice waiting instead
  of pushing the oldest out and its layouts follow a list that still holds a notice while it leaves. Its motion is the
  toolkit's list transition (`NOTICES` in `motion-impl`).
- `components/calendar.tsx` and `components/DateField.tsx`: Ark's DatePicker (value, open state, dismissal, position, grid and
  its keyboard, month and year views). The roughly 380 lines of grid and keyboard code written here before are gone.
  Kept on top: a native `<button>` per day, the weekday headers readable by screen readers, Home and End for the week.
- `components/ChipsInput.tsx`: Ark's TagsInput; with `suggestions`, also Ark's Combobox on the same text box, taken from
  `components/combobox.tsx`. Kept on top: Backspace in the empty box removes the last label at once, labels
  are compared ignoring case, a chip is not edited in place.
- `primitives/switch.tsx`: Ark's Switch (a hidden checkbox inside a `<label>`, with the `switch` role given here). The thumb
  slides with a CSS transition, only with `animated`.
- `primitives/slider.tsx`: Ark's Slider with one thumb. Up and Down are sent again as the arrow that grows or shrinks
  the value in the slider's direction (Right and Left, or Left and Right where it is written from the right).
- `primitives/toggle-group.tsx`: Ark's ToggleGroup, whose arrows (zag's toggle-group 1.45.0) are read as from the left
  whatever its `dir`: where it is written from the right, Left and Right are sent again swapped.
- `internal/direction.tsx`: Ark's `LocaleProvider`, the one way Ark takes a direction (`DirectionProvider`, which
  `AppShell` mounts): the page's direction, given as Ark's default `en-US` from the left and, from the right, as the
  page's `lang` when it is a language written from the right or else `ar`.
- `primitives/avatar.tsx`: Ark's Avatar, for the initials shown until the picture loads and again if it fails.
- `components/combobox.tsx`: Ark's Combobox (filtering as the user types, the list, its keyboard). The list is not moved to
  a portal; the options are filtered here unless the caller answers `onQuery`.
- `primitives/tabs.tsx`: Ark's Tabs (tablist, roving focus, automatic or manual activation, panels). Ark's own indicator
  part is not used: with `animated` the tint is the toolkit's `Highlight`.
- `assemblies/Attachments.tsx`: Ark's FileUpload for the picker (trigger and hidden input) and for the size limit. The
  drop stays `useDropTarget`: Ark's dropzone takes files only, and here a dropped link is an attachment too.
- `assemblies/tree.tsx`: Ark's TreeView and its tree collection (the keys, the first letters typed, one choice, the open
  branches). Kept on top: the loads of a branch's children (not Ark's `loadChildren`, which keeps a branch «loaded» for
  ever and asks again on a second Enter), dropped when the app gives another node; the filter, which opens what leads to
  a find and gives back what the person had opened; the failure of a load said in the row; the rows named by their name
  alone; the branch's control made its `treeitem`, and its rows drawn only while it is open (not Ark's `Branch` and
  `BranchContent`).

## Park UI

- Project: Park UI, https://park-ui.com (repository https://github.com/chakra-ui/park-ui), the styled layer over Ark UI
- Copy read: commit **`102769cc91a9d36753dbc5893c74b7954b495efe`** (2026-02-21) of the repository; recipes in
  `packages/preset/src/recipes/*.ts`, tokens in `packages/preset/src/theme/` (shadows, text styles, radii)
- License: **MIT** (Copyright (c) 2025 cschroeter, full text below)
- **Recipes translated to Tailwind, not installed**: no `@park-ui/*` or `@pandacss/*` package is a dependency; nothing
  of Park's code is copied, only the values of its recipes, written as Tailwind classes on our tokens

What is taken: Park's `md` size as the default (controls 40px, text 14px/20px, labels 14px medium; `sm` 36px and `xs`
32px only inside dense rows), its nested corners l1/l2/l3 = 2/4/6px, as Park ships them and the default here since 2026-11-24 (`--radius-sm/md/lg` in `src/theme-engine.ts`; `soft` 4/6/10px, a step rounder, and `round` 6/10/14px are a theme's choice),
its button and badge variants under our names (solid → `default`, subtle in the neutral gray → `secondary` and
`QUIET_CHIP`, outline, plain → `ghost`; neutral, never the accent, by the owner's rules of 2026-11-20 in
`DESIGN.md`), its `kbd` plain variant, and its layered shadows (xs/sm/md/lg/xl, a drop and a 1px ring) as the
`--elevation-*` variables the engine writes, from its own `drop` color, in place of borders. What is not taken: Park's
colors (the theme engine stays), its input border (Park's gray step 7 is lighter than 3:1: ours stays the `input`
token, WCAG 1.4.11), its 16px text in selects (14px here), its animations (the motion is the toolkit's own, only with `animated`), the spinner of
its loading button (a loop: `loading` keeps the size and may show the caller's `loadingText` instead).

Each file carries the comment `// Park UI (MIT) <recipe> 102769c — recipe translated to Tailwind for @acaprino/sigrid (<URL>)`.

| File | Park UI recipe | Source |
|---|---|---|
| `src/primitives/button.tsx` | `button` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/button.ts |
| `src/primitives/badge.tsx` | `badge` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/badge.ts |
| `src/primitives/checkbox.tsx` | `checkbox` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/checkbox.ts |
| `src/primitives/input.tsx` | `input` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/input.ts |
| `src/primitives/textarea.tsx` | `textarea` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/textarea.ts |
| `src/primitives/kbd.tsx` | `kbd` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/kbd.ts |
| `src/primitives/select.tsx` | `select` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/select.ts |
| `src/primitives/toggle-group.tsx` | `segment-group` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/segment-group.ts |
| `src/primitives/dropdown-menu.tsx` | `menu` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/menu.ts |
| `src/primitives/popover.tsx` | `popover` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/popover.ts |
| `src/primitives/dialog.tsx` | `dialog` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/dialog.ts |
| `src/primitives/sheet.tsx` | `drawer` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/drawer.ts |
| `src/primitives/tooltip.tsx` | `tooltip` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/tooltip.ts |
| `src/primitives/switch.tsx` | `switch` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/switch.ts |
| `src/primitives/slider.tsx` | `slider` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/slider.ts |
| `src/primitives/avatar.tsx` | `avatar` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/avatar.ts |
| `src/primitives/combobox.tsx` | `combobox` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/combobox.ts |
| `src/primitives/tabs.tsx` | `tabs` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/tabs.ts |
| `src/components/form-field.tsx` | `field` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/field.ts |
| `src/components/calendar.tsx` | `date-picker` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/date-picker.ts |
| `src/components/Toasts.tsx` | `toast` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/toast.ts |
| `src/components/DateField.tsx` | `input` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/input.ts |
| `src/components/ChipsInput.tsx` | `tags-input` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/tags-input.ts |
| `src/assemblies/Attachments.tsx` | `file-upload` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/file-upload.ts |
| `src/components/file-drop.tsx` | `file-upload` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/file-upload.ts |
| `src/components/tree.tsx` | `tree-view` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/tree-view.ts |
| `src/components/note.tsx` | `alert` | https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/alert.ts |

Also following Park, without a recipe of their own: the shape and elevation in `src/theme-engine.ts` (its `radii` and
`shadows` tokens) and `src/styles/theme.css` (its type scale and text styles; the tokens of the light navigation column
with the accent-tint selection of the approved preview).

Notes:
- `Toasts.tsx` keeps SmoothUI's dark card (the inverted ink surface of the approved preview); Park's toast is a light
  surface card, so of it only the form is taken (l3, lg elevation, padding, the semibold action, outline keys).
- `components/calendar.tsx`, `components/ChipsInput.tsx`, `assemblies/Attachments.tsx` have nothing of SmoothUI left: their look is
  Park's (date-picker, tags-input, file-upload), their behaviour Ark UI's. They left the SmoothUI table.
- Park's checkbox is square with l1 corners, and that is the toolkit's checkbox. An app can round its own, through
  `--radius-check`.

### Park UI license

```text
MIT License

Copyright (c) 2025 cschroeter

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Fluent 2 (Microsoft)

- Project: Fluent UI, https://github.com/microsoft/fluentui (design language: Fluent 2, https://fluent2.microsoft.design)
- Package read: `@fluentui/tokens`, **not installed**: the values are written in the toolkit, the package is not a
  dependency
- Commit read: `a568b4db7806f8642ab4ad296d2c80ad512de8a8`
- Files read: `packages/tokens/src/global/durations.ts` and `packages/tokens/src/global/curves.ts`
- License: **MIT** (full text below)

What is taken: the **values** of the motion tokens the toolkit uses, and nothing else. No code of Fluent is copied
or adapted, no component, no style, no animation. They are the constants `FLUENT_DURATIONS` and `FLUENT_CURVES` in
`src/internal/motion-impl.tsx`, with Fluent's names.

- Durations: `durationFaster` 100ms, `durationFast` 150ms, `durationNormal` 200ms. The other Fluent durations were
  left out. Sigrid's 320 ms and 400 ms timings are defined in its own [motion registry](src/internal/motion-registry.ts).
- Curves: `curveDecelerateMid` cubic-bezier(0,0,0,1), `curveAccelerateMin` cubic-bezier(0.8,0,0.78,1),
  `curveEasyEase` cubic-bezier(0.33,0,0.67,1).

Sigrid assigns the curves by movement type. Entering decelerates, leaving accelerates and moving in place eases at
both ends. The [motion ADR](docs/adr/0002-motion-registry.md) records the current motion rules and the toolkit's own springs.

The note at the end of Fluent UI's licence is about the fonts and icons referenced in Fluent UI React, not its
tokens.
No font of Fluent is used anywhere in the toolkit, and no icon comes with these token values.

### Fluent UI license

```
MIT License

Copyright (c) Microsoft Corporation.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE

NOTE: Usage of the fonts and icons referenced in Fluent UI React is subject to the terms listed at https://aka.ms/fluentui-assets-license
```


## Icons

Dreamdiver is original Sigrid artwork. The 13 optional families use upstream drawings without a runtime dependency
on their source packages. Sigrid converts SVGs to React glyph nodes, adjusts stroke and colour handling, and
maps the names to its public icons and control glyphs.

### Iconify snapshots

These build-time sources supply seven complete families and extra styles for four existing ones.
The SHA-512 pins live in `scripts/icon-sources.json` in the toolkit checkout. Redistribution of each
drawing follows its upstream licence.

| Project | Pinned snapshot | Licence |
|---|---|---|
| [coolicons](https://github.com/krystonschwarze/coolicons) | [`@iconify-json/coolicons` 1.2.6](https://www.npmjs.com/package/@iconify-json/coolicons/v/1.2.6) | MIT |
| [Keyline](https://github.com/keyline-icons/keyline-icons) | [`@iconify-json/keyline-icons` 1.2.29](https://www.npmjs.com/package/@iconify-json/keyline-icons/v/1.2.29) | MIT |
| [TDesign](https://github.com/Tencent/tdesign-icons) | [`@iconify-json/tdesign` 1.2.20](https://www.npmjs.com/package/@iconify-json/tdesign/v/1.2.20) | MIT |
| [Siemens iX](https://github.com/siemens/ix-icons) | [`@iconify-json/ix` 1.2.14](https://www.npmjs.com/package/@iconify-json/ix/v/1.2.14) | MIT |
| [Iconaut](https://github.com/iconaut-design/icons) | [`@iconify-json/iconaut` 1.2.5](https://www.npmjs.com/package/@iconify-json/iconaut/v/1.2.5) | MIT |
| [Fluent UI](https://github.com/microsoft/fluentui-system-icons) | [`@iconify-json/fluent` 1.2.63](https://www.npmjs.com/package/@iconify-json/fluent/v/1.2.63) | MIT |
| [MingCute](https://github.com/mingcute-design/mingcute-icons) | [`@iconify-json/mingcute` 1.2.10](https://www.npmjs.com/package/@iconify-json/mingcute/v/1.2.10) | Apache 2.0 |
| [Phosphor](https://github.com/phosphor-icons/core) | [`@iconify-json/ph` 1.2.2](https://www.npmjs.com/package/@iconify-json/ph/v/1.2.2) | MIT |
| [Tabler](https://github.com/tabler/tabler-icons) | [`@iconify-json/tabler` 1.2.51](https://www.npmjs.com/package/@iconify-json/tabler/v/1.2.51) | MIT |
| [Remix Icon](https://github.com/Remix-Design/RemixIcon) | [`@iconify-json/ri` 1.2.10](https://www.npmjs.com/package/@iconify-json/ri/v/1.2.10) | Remix Icon License v1.0 |
| [Carbon](https://github.com/carbon-design-system/carbon/tree/main/packages/icons) | [`@iconify-json/carbon` 1.2.30](https://www.npmjs.com/package/@iconify-json/carbon/v/1.2.30) | Apache 2.0 |

The following MIT notice covers coolicons, Keyline, TDesign, Siemens iX, Iconaut and Fluent UI.

```text
MIT License

Copyright (c) 2026 Keyline Icons
Copyright (c) 2020 Microsoft Corporation
Copyright (c) 2022 Siemens AG
Copyright (c) 2026 Kryston Schwarze
Copyright (c) 2026 Iconaut
Copyright (c) 2021-present TDesign

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

[MingCute](https://github.com/mingcute-design/mingcute-icons/blob/main/LICENSE) by MingCute Design is
distributed under the [Apache License 2.0](src/internal/CarbonIcons/LICENSE). The conversion and mapping
above apply to both the line and fill drawings. Notices for the other four projects follow with their base packs.

### Direct sources

The optional Lucide icon pack (`@acaprino/sigrid/icons-lucide`, [`src/internal/LucideIcons/index.tsx`](src/internal/LucideIcons/index.tsx))
extracts 259 24px outline SVG geometries verbatim from **Lucide Icons**
([`lucide-static` 1.88.0](https://www.npmjs.com/package/lucide-static/v/1.88.0),
[upstream repository](https://github.com/lucide-icons/lucide)) with zero runtime dependency. It is rendered with
Sigrid's shared theme stroke when an app mounts `<IconProvider pack={LUCIDE_ICONS}>`.

**ISC** (with Feather-derived icons under **MIT**, Copyright (c) 2013-present Cole Bemis)

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

MIT License (for Feather-derived icons in Lucide)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

The optional Tabler icon pack (`@acaprino/sigrid/icons-tabler`, [`src/internal/TablerIcons/index.tsx`](src/internal/TablerIcons/index.tsx))
extracts 260 24px outline SVG geometries verbatim from **Tabler Icons**
([`@tabler/icons` 3.55.0](https://www.npmjs.com/package/@tabler/icons/v/3.55.0),
[upstream repository](https://github.com/tabler/tabler-icons)) with zero runtime dependency.

**MIT** (Copyright (c) 2020-2026 Paweł Kuna)

```text
MIT License

Copyright (c) 2020-2026 Paweł Kuna

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

The optional Phosphor icon pack (`@acaprino/sigrid/icons-phosphor`, [`src/internal/PhosphorIcons/index.tsx`](src/internal/PhosphorIcons/index.tsx))
extracts 259 regular/bold contour geometries verbatim from **Phosphor Icons**
([`@phosphor-icons/core` 2.1.1](https://www.npmjs.com/package/@phosphor-icons/core/v/2.1.1),
[upstream repository](https://github.com/phosphor-icons/core)) with zero runtime dependency.

**MIT** (Copyright (c) 2023 Phosphor Icons)

```text
MIT License

Copyright (c) 2023 Phosphor Icons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

The optional Hugeicons pack (`@acaprino/sigrid/icons-hugeicons`, [`src/internal/HugeiconsIcons/index.tsx`](src/internal/HugeiconsIcons/index.tsx))
extracts 260 24px outline SVG geometries verbatim from **Hugeicons Free**
([`@hugeicons/core-free-icons` 4.4.0](https://www.npmjs.com/package/@hugeicons/core-free-icons/v/4.4.0),
[upstream repository](https://github.com/hugeicons/hugeicons-react)) with zero runtime dependency.

**MIT** (Copyright (c) 2025 Hugeicons)

```text
MIT License

Copyright (c) 2025 Hugeicons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

The optional IBM Carbon pack ([`@acaprino/sigrid/icons-carbon`](src/internal/CarbonIcons/index.tsx)) contains
selected geometry from [Carbon Icons](https://github.com/carbon-design-system/carbon/tree/main/packages/icons),
[`@carbon/icons` 11.92.0](https://www.npmjs.com/package/@carbon/icons/v/11.92.0). Copyright IBM Corp.
Licensed under the [Apache License 2.0](src/internal/CarbonIcons/LICENSE). Sigrid converted the 32px SVGs to
React glyph nodes, mapped the icon names and adjusted the viewBox of the emphasized check. The package has
no runtime dependency on Carbon.

The optional Remix Icon pack (`@acaprino/sigrid/icons-remix`, [`src/internal/RemixIcons/index.tsx`](src/internal/RemixIcons/index.tsx))
extracts 256 24px line contour geometries verbatim from **Remix Icon**
([`remixicon` 4.9.1](https://www.npmjs.com/package/remixicon/v/4.9.1),
[upstream repository](https://github.com/Remix-Design/RemixIcon)) with zero runtime dependency. This project uses
icons from Remix Icon (https://remixicon.com), licensed under the **Remix Icon License v1.0** (Copyright (c)
2017-2026 Remix Design). The Remix Icon geometries remain governed by the Remix Icon License v1.0: permitted as
functional UI icons inside design systems and apps, never sold as a standalone icon pack or used as a brand logo,
trademark, or app mark.

The earlier multi-pack sets (`lucide-react` as a runtime dependency, Fluent Color, Phosphor Duotone, Solar Duotone,
Fluent Emoji Flat and Twemoji) left on 2026-11-23 and 2026-11-24.

## TanStack Table, TanStack Virtual, dnd-kit, TipTap, React Flow, xterm, Dockview and CodeMirror

More libraries carry behaviour, each under one part and each in its own entry of the package, so an app loads a
library only if it uses the part (the owner's decision of 2026-11-23: a table, a long list, a list put in order and
formatted text are what the apps of the suite need next, and none is worth writing again; and of 2026-11-25, for
Shinatama's migration: a terminal and a code view; and for Jupiter's: a dock of panels). They are npm dependencies
pinned to the exact version, installed and unmodified, never copied into `src/`. As with Ark UI, the form is the
toolkit's: its tokens, its `Table` parts, its `Toolbar` and its icons.

- **TanStack Table**: `@tanstack/react-table` 9.3.1 (**MIT**, Copyright (c) 2016 Tanner Linsley), with
  `@tanstack/table-core` and `@tanstack/react-store` that it depends on. The columns and the sorting of `DataTable`.
- **TanStack Virtual**: `@tanstack/react-virtual` 3.14.26 (**MIT**, Copyright (c) 2021-present Tanner Linsley), with
  `@tanstack/virtual-core`. Which rows are in the page, for `DataTable` with `virtual` and for `VirtualList`.
- **dnd-kit**: `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0 and `@dnd-kit/utilities` 3.2.2 (**MIT**, Copyright (c)
  2021, Claudéric Demers), with `@dnd-kit/accessibility`. The dragging and the keyboard of `ReorderList`. The words
  screen readers hear are the app's (`words.reorder`), not the library's.
- **TipTap**: `@tiptap/react`, `@tiptap/starter-kit` and `@tiptap/pm` 3.33.0 (**MIT**, Copyright (c) 2025, Tiptap GmbH),
  with `@tiptap/core`, the extensions of the starter kit and the ProseMirror packages (**MIT**, Marijn Haverbeke) under
  them. The editing of `RichTextField`. The three packages are pinned to one version, which TipTap asks for.

- **React Flow**: `@xyflow/react` 13.0.2 (**MIT**, Copyright (c) 2019-2025 webkid GmbH), with `@xyflow/system`,
  `zustand` and `classcat` that it depends on. The canvas of `GraphCanvas`: pan and zoom, the lines, the joining of
  two things by hand, the small map. Its `base.css` (layout only, no look) is inside the package's `graph.css`. Its
  name stays in sight at the foot of the canvas, as its makers ask of whoever does not subscribe to React Flow Pro.
- **dagre**: `@dagrejs/dagre` 3.1.3 (**MIT**, Copyright (c) 2012-2014 Chris Pettitt), with `@dagrejs/graphlib`. The
  places of the things of `GraphCanvas`, by ranks.
- **xterm.js**: `@xterm/xterm` 6.0.0 and `@xterm/addon-fit` 0.11.0 (**MIT**, Copyright (c) 2017-2019, The xterm.js
  authors; 2014-2016, SourceLair Private Company; 2012-2013, Christopher Jeffrey). The emulation of `Terminal`, and the
  fit of its rows and columns to its box. No other addon is used (a search and the links are the toolkit's own). xterm's
  own stylesheet (`css/xterm.css`) is carried inside `./terminal` as text and put in the page by the part, so an app
  imports no CSS for it; the colours xterm cannot take as `var()` are read from the tokens.
- **Dockview**: `dockview-react` 8.11.1 (**MIT**, Copyright (c) 2021 mathuo), with `dockview` and `dockview-core` that
  it depends on. The docking of `Dock`: the grid of groups, the tabs, the drags and their drop targets, the floating
  groups, the windows of their own, the groups of tabs, the layout saved and put back, the announcements. Only the free
  packages are used (no `dockview-enterprise`). Dockview's own stylesheet (`dist/styles/dockview.css`) is carried inside
  `./dock` as text and put in the page by the part, with the toolkit's theme of it (`dock.css`, its variables from the
  tokens), so an app imports no CSS for it.
- **CodeMirror 6**: `@codemirror/view` 6.43.15, `@codemirror/state` 6.7.6, `@codemirror/language` 6.13.1,
  `@codemirror/commands` 6.11.1, `@codemirror/search` 6.7.2, and the languages `@codemirror/lang-css` 6.3.1,
  `@codemirror/lang-html` 6.4.12, `@codemirror/lang-javascript` 6.2.5, `@codemirror/lang-json` 6.0.2,
  `@codemirror/lang-markdown` 6.5.2, `@codemirror/lang-python` 6.2.1 and `@codemirror/lang-rust` 6.0.2, with
  `@lezer/highlight` 1.2.5 (**MIT**, Copyright (C) 2018-2021 by Marijn Haverbeke and others), and under them
  `@codemirror/autocomplete`, `@codemirror/lint`, `@codemirror/streamparser`, the Lezer parsers (`@lezer/common`,
  `@lezer/lr`, `@lezer/css`, `@lezer/html`, `@lezer/javascript`, `@lezer/json`, `@lezer/markdown`, `@lezer/python`,
  `@lezer/rust`), `@marijn/find-cluster-break`, `crelt` and `style-mod` (all **MIT**). The editing, the highlighting and the
  search of `CodeView`. The packages are the versions Shinatama pinned. Each language is its own chunk, loaded when a file of
  it is shown. The theme is the toolkit's: made from the tokens.
- **Recharts**: `recharts` 3.11.2 (**MIT**, Copyright (c) 2015-present Recharts Group), with `@reduxjs/toolkit`,
  `react-redux`, `reselect`, `immer`, `es-toolkit`, `decimal.js-light`, `eventemitter3`, `tiny-invariant` (all **MIT**)
  and `victory-vendor` (**MIT AND ISC AND BSD-3-Clause**) that it depends on. The plotting engine behind `LineChart`,
  `BarChart`, `PieChart` and `RadialGauge` in `./chart`, styled with the toolkit's tokens, `hueScale`, non-animated
  rendering, raised tooltips and R10 dot legends.

The layer tests check that the main entry does not statically load these libraries. The CodeMirror languages are
reached with `import()` in `code-languages.ts` and pinned in `package.json`.

| File | Library | Entry of the package |
|---|---|---|
| `src/assemblies/DataTable.tsx` | `@tanstack/react-table`, `@tanstack/react-virtual` | `./table` |
| `src/components/virtual-list.tsx` | `@tanstack/react-virtual` | `./virtual` |
| `src/components/reorder-list.tsx` | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | `./reorder` |
| `src/assemblies/RichTextField.tsx` | `@tiptap/react`, `@tiptap/starter-kit` | `./rich-text` |
| `src/assemblies/GraphCanvas.tsx` | `@dagrejs/dagre`, `@xyflow/react` | `./graph` |
| `src/assemblies/Terminal.tsx` | `@xterm/addon-fit`, `@xterm/xterm` | `./terminal` |
| `src/assemblies/terminal-theme.ts` | `@xterm/xterm` | `./terminal` |
| `src/assemblies/Dock.tsx` | `dockview-react` | `./dock` |
| `src/assemblies/CodeView.tsx` | `@codemirror/commands`, `@codemirror/language`, `@codemirror/search`, `@codemirror/state`, `@codemirror/view` | `./code` |
| `src/assemblies/code-theme.ts` | `@codemirror/language`, `@codemirror/state`, `@codemirror/view`, `@lezer/highlight` | `./code` |
| `src/assemblies/code-languages.ts` | `@codemirror/state` | `./code` |
| `src/components/Chart.tsx` | `recharts` | `./chart` |

## Tauri's API

The `./tauri` entry wires the toolkit's window parts to a Tauri window, from the page's side. Its source is `tauri/`,
outside `src/`: the toolkit itself knows no shell (`test/no-shell.test.ts`).

- **Tauri**: `@tauri-apps/api` 2.12.5 (**Apache-2.0 OR MIT**, Copyright (c) 2017 - Present Tauri Apps Contributors,
  https://github.com/tauri-apps/tauri). Not a dependency: an optional peer (`^2.0.0`), which an app installs only if
  it imports `@acaprino/sigrid/tauri`, and a development dependency pinned to the exact version, for the types and the
  tests. Installed and unmodified, never copied. `tauri/api.ts` imports it only inside its functions, with `import()`,
  and the build keeps it out of the bundle: a page in a browser that imports the entry loads none of it.
- The ways of the window's buttons, of the zoom and of Snap Layouts are those of Imago's windows (the owner's own
  app), written again for the entry.

## Mermaid

The `./mermaid` entry draws diagrams written as text (`MermaidDiagram`, and `mermaidPlugin` for the «```mermaid» fences
of a Markdown text).

- **Mermaid**: `mermaid` 12.4.1 (**MIT**, Copyright (c) 2014 - 2022 Knut Sveidqvist, https://github.com/mermaid-js/mermaid).
  Not a dependency: an optional peer (`^12.0.0`), which an app installs only if it imports `@acaprino/sigrid/mermaid`,
  and a development dependency pinned to the exact version, for the types, the showcase and the tests. Installed and
  unmodified, never copied. `src/components/MermaidDiagram.tsx` imports it with `import()` when the first diagram is
  drawn, and the build keeps it out of the bundle. It is run in its `strict` security level and given the toolkit's
  tokens as the variables of its `base` theme.

## Browser tests

The showcase scenarios in `test/browser/` use [Playwright](https://github.com/microsoft/playwright) 1.65.2
by Microsoft under Apache-2.0. It is an exact development dependency.

## The page as drawn

`sigrid-look` (`bin/sigrid-look.mjs`) drives a browser with
[playwright-core](https://github.com/microsoft/playwright) 1.65.2 by Microsoft under Apache-2.0, the same driver
without a browser of its own. It is an exact dependency, so the command runs in an app that installed nothing for
it; it downloads no browser, and is loaded only when the command runs.

## SmoothUI

- Project: SmoothUI, https://smoothui.dev (repository https://github.com/educlopez/smoothui)
- Release: **4.0.0** (`base-nova` registry, Base UI primitives)
- License: **MIT** (full text below)
- Decision: ADR-0009 v3 (Accepted, 2026-11-08)

The files below are copied from the SmoothUI registry and **adapted** for `@acaprino/sigrid`. Each file carries a
source header.

| File | Slug SmoothUI | Source |
|---|---|---|
| `src/components/Toasts.tsx` | `toast` | https://smoothui.dev/r/base-nova/toast.json |
| `src/components/empty.tsx` | `empty` | https://smoothui.dev/r/base-nova/empty.json |

`Empty` keeps the structure and `data-slot` names. `Toasts` keeps the inverted notice face, with Park's toast
recipe for the form, Ark's Toast for behaviour and Sigrid's list transition for motion. Earlier appearances of
SmoothUI in controls are recorded in the [historical register](docs/component-provenance.md#smoothui-and-base-ui).

### SmoothUI license

```text
MIT License

Copyright (c) 2024 Eduardo Calvo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Motion and class helpers

Three more npm dependencies, pinned to the exact version, installed and unmodified, never copied into `src/`. Each
licence is the one in the package's own folder in `node_modules`.

- **Motion**: `motion` 14.6.0 (**MIT**, Copyright (c) 2024 Motion B.V., https://github.com/motiondivision/motion),
  with `framer-motion`, `motion-dom` and `motion-utils` 14.6.0 (**MIT**, Copyright (c) 2018 Framer B.V.) that it
  depends on. The core levels load it only through `src/internal/motion-impl.tsx` in a separate chunk when an app turns
  motion on (`animated` or `MotionProvider`); optional subpath entries `./avatar-picker` and `./widget-grid`
  import `motion/react` on demand when used.
- **clsx**: `clsx` 2.1.1 (**MIT**, Copyright (c) Luke Edwards, https://github.com/lukeed/clsx), and **tailwind-merge**:
  `tailwind-merge` 3.7.0 (**MIT**, Copyright (c) 2021 Dany Castillo, https://github.com/dcastil/tailwind-merge). Joined
  in `cn` (`src/lib/utils.ts`), which every part uses to put its classes together.

## Fonts

The woff2 files under `src/styles/fonts/` come with the package, unmodified (`src/styles/fonts.css` loads them). The
copyright and the licence below are the ones written in the files' own name table.

- **Instrument Sans** v4 (**SIL Open Font License 1.1**, Copyright 2022 The Instrument Sans Project Authors):
  Latin and extended Latin variable WOFF2 files in normal and italic, from
  [`@fontsource-variable/instrument-sans` 5.3.0](https://www.npmjs.com/package/@fontsource-variable/instrument-sans/v/5.3.0).
  Sigrid exposes weights 400–600 and uses this face by default. The [full licence](src/styles/fonts/instrument-sans-OFL.txt)
  ships with the files.
- **IBM Plex Sans** 3.201 (**SIL Open Font License 1.1**, Copyright 2019 IBM Corp.): the
  Latin and extended Latin files of `@fontsource/ibm-plex-sans` 5.2, weights 400, 500 and 600
  (`ibm-plex-sans-latin-*.woff2`, `ibm-plex-sans-latin-ext-*.woff2`). Available through `applyFont(el, 'plex')`.
- **Inter** 4.001 (**SIL Open Font License 1.1**, Copyright 2016 The Inter Project Authors, https://github.com/rsms/inter):
  `inter-0.woff2` to `inter-6.woff2`, at the same three weights. The fallback in every stack, for the glyphs outside
  Latin.
- **Source Sans 3** ([SIL Open Font License 1.1](src/styles/fonts/source-sans-3-OFL.txt), Copyright 2010–2020 Adobe, Reserved Font Name “Source”). Unmodified Latin and extended Latin variable WOFF2 files (normal and italic) from [@fontsource-variable/source-sans-3 5.3.2](https://www.npmjs.com/package/@fontsource-variable/source-sans-3/v/5.3.2).
- **Plus Jakarta Sans** ([SIL Open Font License 1.1](src/styles/fonts/plus-jakarta-sans-OFL.txt), Copyright 2020 The Plus Jakarta Sans Project Authors). Unmodified Latin and extended Latin WOFF2 files from [@fontsource-variable/plus-jakarta-sans 5.3.1](https://www.npmjs.com/package/@fontsource-variable/plus-jakarta-sans/v/5.3.1).
- **Geist** ([SIL Open Font License 1.1](src/styles/fonts/geist-OFL.txt), Copyright 2024 The Geist Project Authors). Unmodified Latin and extended Latin WOFF2 files from [@fontsource-variable/geist 5.3.1](https://www.npmjs.com/package/@fontsource-variable/geist/v/5.3.1).
- **Geist Mono** ([SIL Open Font License 1.1](src/styles/fonts/geist-mono-OFL.txt), Copyright 2024 The Geist Project Authors). Unmodified Latin and extended Latin WOFF2 files from [@fontsource-variable/geist-mono 5.3.1](https://www.npmjs.com/package/@fontsource-variable/geist-mono/v/5.3.1).
- **IBM Plex Mono** ([SIL Open Font License 1.1](src/styles/fonts/ibm-plex-mono-OFL.txt), Copyright 2017 IBM Corp). Unmodified Latin and extended Latin WOFF2 files from [@fontsource/ibm-plex-mono 5.3.2](https://www.npmjs.com/package/@fontsource/ibm-plex-mono/v/5.3.2).
- **Lexend** (**SIL Open Font License 1.1**, Copyright 2019 The Lexend Project Authors, https://github.com/googlefonts/lexend):
  Latin and extended Latin variable WOFF2 files (normal, weights 400–600) from
  [`@fontsource-variable/lexend` 5.3.1](https://www.npmjs.com/package/@fontsource-variable/lexend/v/5.3.1). Available through `applyFont(el, 'lexend')`.
- **Atkinson Hyperlegible Next** (**SIL Open Font License 1.1**, Copyright 2020–2024 The Atkinson Hyperlegible Next Project Authors, https://github.com/googlefonts/atkinson-hyperlegible-next):
  Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–600) from
  [`@fontsource-variable/atkinson-hyperlegible-next` 5.3.1](https://www.npmjs.com/package/@fontsource-variable/atkinson-hyperlegible-next/v/5.3.1). Available through `applyFont(el, 'atkinson')`.
- **Nunito** (**SIL Open Font License 1.1**, Copyright 2014 The Nunito Project Authors, https://github.com/googlefonts/nunito):
  Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–700) from
  [`@fontsource-variable/nunito` 5.3.1](https://www.npmjs.com/package/@fontsource-variable/nunito/v/5.3.1). Available through `applyFont(el, 'nunito')`. Kinetic uses Nunito for text and titles.
- **Source Serif 4** (**SIL Open Font License 1.1**, Copyright Adobe / Google Fonts, https://github.com/adobe-fonts/source-serif):
  Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–600) from
  [`@fontsource-variable/source-serif-4` 5.3.2](https://www.npmjs.com/package/@fontsource-variable/source-serif-4/v/5.3.2). Available through `applyFont(el, 'serif')` and `applyHeadingFont(el, 'serif')`.
- **Exo 2** (**SIL Open Font License 1.1**, Copyright 2013 The Exo 2 Project Authors, https://github.com/googlefonts/Exo-2.0):
  Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–600) from
  [`@fontsource-variable/exo-2` 5.3.1](https://www.npmjs.com/package/@fontsource-variable/exo-2/v/5.3.1). Available through `applyFont(el, 'exo')` and the `neotokyo` theme.
- **Chakra Petch** (**SIL Open Font License 1.1**, Copyright 2018 The Chakra Petch Project Authors, https://github.com/m4rc1e/Chakra-Petch):
  Latin and extended Latin static WOFF2 files (normal and italic, weights 400, 500 and 600) from
  [`@fontsource/chakra-petch` 5.3.1](https://www.npmjs.com/package/@fontsource/chakra-petch/v/5.3.1). Available through `applyFont(el, 'chakra')`, `applyHeadingFont(el, 'chakra')` and the `neotokyo` theme.
- **JetBrains Mono** (**SIL Open Font License 1.1**, Copyright 2020 The JetBrains Mono Project Authors, https://github.com/JetBrains/JetBrainsMono):
  Latin and extended Latin variable WOFF2 files (normal, weights 400–600) from
  [`@fontsource-variable/jetbrains-mono` 5.3.1](https://www.npmjs.com/package/@fontsource-variable/jetbrains-mono/v/5.3.1). Available through `applyFont(el, 'mono')`, `applyNumericFont(el, 'mono')` and the `neotokyo` / `margin` themes.
- **Figtree** (**SIL Open Font License 1.1**, Copyright 2022 The Figtree Project Authors, https://github.com/erikdkennedy/figtree):
  Latin and extended Latin variable WOFF2 files (normal and italic, weights 400–700) from
  [`@fontsource-variable/figtree` 5.2.10](https://www.npmjs.com/package/@fontsource-variable/figtree/v/5.2.10). Available through `applyFont(el, 'figtree')`. Kinetic uses Figtree for numeric roles via `applyNumericFont`.
- **Archivo** (**SIL Open Font License 1.1**, Copyright 2020 The Archivo Project Authors, https://github.com/Omnibus-Type/Archivo):
  Latin and extended Latin variable weight+width WOFF2 files (normal, weights 400–600, stretch 62%–125%) from
  [`@fontsource-variable/archivo` 5.3.0](https://www.npmjs.com/package/@fontsource-variable/archivo/v/5.3.0). Available through `applyFont(el, 'archivo')`, `applyHeadingFont(el, 'archivo', 600, '108%')` and `applyNumericFont(el, 'archivo', { stretch: '108%' })`.

## charles-design-laws

- Project: `charles-design-laws`, a skill of https://github.com/LemonFace0309/charles-skills
  (`skills/drops/charles-design-laws`)
- Copy read: commit **`37692481effc68b1f66597e23d88900a35495970`** of the repository (read on 2026-11-24)
- License: **MIT** (Copyright (c) 2026 Charles Liu, full text below)
- **Adapted, not installed or copied**: `docs/design-laws.md` follows the skill's procedure (eight steps, twenty laws
  in its order, the form of a written review) and says, for each law, what the toolkit does and what the app does;
  where the toolkit chooses otherwise it says so. The skill's own text is not in the package. The laws are Jon
  Yablonski's Laws of UX (https://lawsofux.com), with progressive disclosure, recognition over recall and the default
  effect, as the skill credits them.

```text
MIT License

Copyright (c) 2026 Charles Liu

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## zero-slop-design

`tools/zero-slop-design/` is the tool that lints `DESIGN.md` and checks sources against it (`npm run design:lint`,
`npm run design:check`). It comes with the package since `sigrid-check` runs it in an app. Its licence and the
notices of what it bundles are in that folder: `LICENSE` and `THIRD_PARTY_NOTICES.md`.

## Showcase shaders

The [Shaders gallery](showcase/shaders/index.tsx) uses [`shaders` 5.0.1](https://www.npmjs.com/package/shaders/v/5.0.1)
as a development dependency. Its React renderer and shader tools load for animation or photo processing.
The npm toolkit has no runtime dependency on them.

| Package | Licence | Copyright |
|---|---|---|
| `shaders` 5.0.1 | [MIT](https://unpkg.com/shaders@5.0.1/LICENSE) | 2026 Shader Effects Inc. |
| `typegpu` 0.12.11 | [MIT](https://unpkg.com/typegpu@0.12.11/LICENSE) | 2025 Software Mansion |
| `tinyest` 0.3.4 | [MIT](https://unpkg.com/tinyest@0.3.4/LICENSE) | 2025 Software Mansion |
| `typed-binary` 4.3.5 | [MIT](https://unpkg.com/typed-binary@4.3.5/LICENSE) | 2026 Iwo Plaza |
| `tsover-runtime` 0.0.7 | [Apache 2.0](https://unpkg.com/tsover-runtime@0.0.7/LICENSE) | See package licence |

The gallery bundles three example images in `showcase/shaders/` under the
[Pexels License](https://www.pexels.com/license/). The JPEGs were retrieved on 2026-12-13
at up to 1440 × 1440 pixels. The corresponding WebP previews include the effects.
`aftertouch.mp4` shows the animated Aftertouch effect on `palm.jpg`.

| Study | File | Original | Photographer |
|---|---|---|---|
| Red grasp | `grip.jpg` | [Close-up of Hand](https://www.pexels.com/photo/close-up-of-hand-18782640/) | Anastasiya Badun |
| Frosted figure | `portrait.jpg` | [Close-up Shot of a Man Wearing Black Shirt on White Background](https://www.pexels.com/photo/close-up-shot-of-a-man-wearing-black-shirt-on-white-background-15014092/) | Casey Bebernes |
| Aftertouch | `palm.jpg` | [Person's Left Palm on Black Background](https://www.pexels.com/photo/persons-left-palm-on-black-background-3667652/) | KEHN HERMANO |

## Showcase photographs

The example app Farther ([`showcase/written/farther.tsx`](showcase/written/farther.tsx)) shows five photographs from
Wikimedia Commons, served by the showcase from `showcase/public/photos/`. They are the 960px thumbnails of the
originals, saved again as JPEG at quality 78; `cover.jpg` is cut from it to its right-hand 580 × 540 pixels (the open
sea and the boats, where the words of the first screen lie), saved at quality 82. They are not part of the npm package:
the copy of the example in `agents/examples` names them, and an app that starts from it brings its own pictures. The
app shows each credit where the photograph is shown: the first screen, the card of the trip, the page of a place, and
one line under each list of places for the small pictures before their names. The licences are linked above.

| File | Original | Author | Licence |
|---|---|---|---|
| `cover.jpg` | [Top-down aerial of Kira Panagia Monastery Marina, Alonnisos, Greece (51696028628).jpg](https://commons.wikimedia.org/wiki/File:Top-down_aerial_of_Kira_Panagia_Monastery_Marina,_Alonnisos,_Greece_(51696028628).jpg) | dronepicr | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `lofoten.jpg` | [Reine---Lofoten-Islands.JPG](https://commons.wikimedia.org/wiki/File:Reine---Lofoten-Islands.JPG) | Peleg | Public domain |
| `faroe.jpg` | [View from Eggjarnar towards Westcoast of Suduroy and Beinisvord.JPG](https://commons.wikimedia.org/wiki/File:View_from_Eggjarnar_towards_Westcoast_of_Suduroy_and_Beinisvord.JPG) | Eileen Sandá | Public domain |
| `azores.jpg` | [Azoren Flores Poco da Alagoinha.jpg](https://commons.wikimedia.org/wiki/File:Azoren_Flores_Poco_da_Alagoinha.jpg) | Dreizung | Public domain |
| `hebrides.jpg` | [Luskentyre Beach (49236625661).jpg](https://commons.wikimedia.org/wiki/File:Luskentyre_Beach_(49236625661).jpg) | A_Peach | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |

## Offline emoji artwork packs

Sigrid ships six optional, tree-shaken offline emoji packs (`@acaprino/sigrid/emojis-*`) consumed via `<EmojiProvider>` or `EmojiPicker emojiPack`. Apps that use native system emojis load zero bytes from these entries.

| Pack entry | Upstream repository & pinned commit | Assets included | Licence |
|---|---|---|---|
| `@acaprino/sigrid/emojis-fluent-flat` | [microsoft/fluentui-emoji](https://github.com/microsoft/fluentui-emoji/tree/1ffb34c752ecf5d402f04cfb4b392c77f57c54bc) (`1ffb34c`) | 546 Flat 2D SVGs (base + skin tones) | [MIT](https://github.com/microsoft/fluentui-emoji/blob/1ffb34c752ecf5d402f04cfb4b392c77f57c54bc/LICENSE) |
| `@acaprino/sigrid/emojis-fluent-color` | [microsoft/fluentui-emoji](https://github.com/microsoft/fluentui-emoji/tree/1ffb34c752ecf5d402f04cfb4b392c77f57c54bc) (`1ffb34c`) | 546 Color 2D shaded SVGs (base + skin tones) | [MIT](https://github.com/microsoft/fluentui-emoji/blob/1ffb34c752ecf5d402f04cfb4b392c77f57c54bc/LICENSE) |
| `@acaprino/sigrid/emojis-fluent-hc` | [microsoft/fluentui-emoji](https://github.com/microsoft/fluentui-emoji/tree/1ffb34c752ecf5d402f04cfb4b392c77f57c54bc) (`1ffb34c`) | 356 High Contrast monochrome tintable SVGs | [MIT](https://github.com/microsoft/fluentui-emoji/blob/1ffb34c752ecf5d402f04cfb4b392c77f57c54bc/LICENSE) |
| `@acaprino/sigrid/emojis-fluent-3d` | [microsoft/fluentui-emoji](https://github.com/microsoft/fluentui-emoji/tree/1ffb34c752ecf5d402f04cfb4b392c77f57c54bc) (`1ffb34c`) | 546 3D PNGs converted to 64px WebP (base + skin tones) | [MIT](https://github.com/microsoft/fluentui-emoji/blob/1ffb34c752ecf5d402f04cfb4b392c77f57c54bc/LICENSE) |
| `@acaprino/sigrid/emojis-noto` | [googlefonts/noto-emoji](https://github.com/googlefonts/noto-emoji/tree/3f09871afd5de7289104b2feb6192f5c196af32a) (`3f09871`) | 567 source SVGs (`2D/svg/` & `third_party/region-flags/waved-svg/`; excludes OFL font binaries) | [Apache 2.0](https://github.com/googlefonts/noto-emoji/blob/3f09871afd5de7289104b2feb6192f5c196af32a/LICENSE) |
| `@acaprino/sigrid/emojis-blobmoji` | [C1710/blobmoji](https://github.com/C1710/blobmoji/tree/7dd14d2b0141693485fd26bc35817bd290352a79) (`7dd14d2`) | 478 source SVGs (`svg/` & `svg15/`) | [Apache 2.0](https://github.com/C1710/blobmoji/blob/7dd14d2b0141693485fd26bc35817bd290352a79/LICENSE) |

```text
Microsoft Fluent Emoji — Copyright (c) Microsoft Corporation. Licensed under the MIT License.
Google Noto Emoji SVG source — Copyright 2013–2026 Google LLC. Licensed under the Apache License, Version 2.0.
Blobmoji SVG source — Copyright C1710 & Google LLC contributors. Licensed under the Apache License, Version 2.0.
```
