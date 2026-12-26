# Reviewing native interaction and accessibility

Use this guide when reviewing a change to navigation, gestures, overlays, form controls, motion, theme tokens, or the Tauri bridge. Sigrid targets desktop and mobile browsers and Tauri webviews. Test with touch and pointer input, LTR and RTL, light and dark themes, and motion enabled and disabled.

## What to verify for every change

| Area | Acceptance criteria |
|---|---|
| Android Back | Each API and event channel owns one listener and its own LIFO handler stack. An event received after unmount does nothing. Back gives the top overlay one Escape, then falls through if the overlay declines. On the root, native Back uses webview history when available and finishes the activity otherwise. Verify capability failures and older JS APIs. |
| Gesture lifecycle | Before axis lock, vertical scrolling and pinch zoom remain usable. After lock, only the matching contact can commit. A second touch, lost capture, cancellation, external value change or disabled gesture clears tracking and transforms. The detent predicate agrees with the release predicate, including vertical drift and RTL. |
| Scroll at rest | `ItemGroup settle` moves the list only after the finger lifts and the scroll stops, by 24px at most, never at either end, and once: the settle's own `scrollend` finds nothing left to do. Test the path without `scrollend` (older WKWebView), a real drag and motion off. The fade before a `PillBar` follows the scroll position, leaves the last row whole and is absent on the quiet ground. |
| Overlays | Verify a real Ark/Zag overlay nested in another overlay. Escape closes one layer, restores focus, and leaves app commands idle. A non-modal inspector leaves Escape to the focused control when appropriate. A bottom sheet keeps its grabber visible while the body scrolls and clears its close target. Only a user drag emits snap feedback. |
| Focus and ARIA | Read controls by their accessible name, description and state. Clear, close, reset and navigation actions leave focus where the next interaction starts. Check partial input, required fields and invalid fields through their actual form wrapper. Keep unrelated interactive controls outside listboxes. |
| Press and contrast | Inspect compiled CSS and pressed states in a real browser. Test rest, hover and active fills as opaque colors, including highlighted rows, animated pills and destructive buttons. Check contrast on every relevant background and use the exact foreground paired with each state. Verify nested theme overrides. |
| Motion | Follow the [Motion Primitives + Sigrid shell protocol](../../docs/motion.md) and [test the named movement](../testing.md#testing-motion). Verify the trigger, timing and cleanup share the same settings. Initial values and saved labels stay still. A rapid second action must leave the latest state readable and actionable. |
| Panels and navigation | Open a branch or detail panel with a pointer, close it while moving and repeat by keyboard. Check `aria-expanded`, focus and the tab order immediately. A closing panel must stop accepting input. Retapping a tab resets the deepest visible scrolled pane and only smooth-scrolls when motion is enabled. |
| React lifecycle | Test setup and teardown under Strict Mode. Exercise concurrent or suspended renders where the code tracks a committed list or DOM state. Effects must clean up observers, timers and listeners. An abandoned render must not update state used by an active subscription or animation. |
| Native feedback | Verify native calls with the documented capability and plugin installed. Suppress haptics in background tabs and for programmatic updates. Check burst handling, serializable payloads and error reporting. |

## Verification

Run the design lint and code checks, all three TypeScript checks, and `npm test` for the Vitest regressions and Playwright scenarios. Run `npm run build` and inspect the built CSS where cascade, pointer media queries or motion tokens are involved. Regenerate the catalogue using `npm run agents` after API changes.

When theme or motion defaults change, compare the first paint in [theme/tokens.css](../../src/styles/theme/tokens.css)
with the values the engine applies. Check the [motion rules](../../src/styles/theme/motion.css) with motion allowed
and reduced. Regenerate `docs/tokens.css` with `npm run tokens` and verify it with `npm run tokens:check`.

Use the showcase in a wide viewport and at 390px. Check touch targets, nested light and dark previews, focus and scroll recovery, and drag cancellation. Repeat the native checks on Android WebView and iOS WKWebView before treating simulator or desktop results as device coverage. Include hardware or predictive Back, keyboard opening and closing, pinch zoom, multi-touch and a scrolled bottom sheet.

Each neighboring touch control needs its own 44 × 44px press area. At narrow widths and under zoom, keep the focus indicator below fixed bars and above the keyboard. Check increased text spacing for clipped labels and controls. Move the pointer from the tooltip trigger onto the hint and press Escape inside a dialog. The hint should stay open during the crossing, then close before the dialog. Where it lies over another control, it should close as soon as the pointer comes onto it.

- [WCAG 2.2 Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)
- [WCAG 2.2 Text Spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing)
- [WCAG 2.2 Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus)


## Review record for `f09a717`

The original review blocked the commit and classified 40 findings as 7 critical, 24 high and 9 medium. It covered the changed toolkit, showcase, documentation and tests. Its evidence included source inspection, the compiled stylesheet, OKLCH calculations, contrast measurements, and the installed Ark/Zag and Tauri 2.12.5 code. Toolkit and Tauri typechecks passed in the reviewed revision. The original review recorded a clean production dependency audit and flagged the absence of React hooks and accessibility linting and a formatting check.

### Critical and high findings in the changes

| Ref. | Finding and follow-up criterion |
|---|---|
| 1 | [Android Back](../../tauri/back.ts) took over the OS dispatcher but did nothing at the root. Unhandled native events must go back in history or finish the Android activity. Cover missing permissions and compatibility with older Tauri. |
| 2 | Back stacks could cross API or custom-event channels. Scope each stack to its listener and reject stale callbacks after the last consumer unmounts. |
| 3 | Back sent two Escape events to connected overlays. A single bubbling event should reach Ark/Zag and leave underlying overlays open. The regression test must allow asynchronous close. |
| 4 | [NavPages](../../src/layout/nav-pages.tsx) could stay translated after a mismatched pointer or lost capture. Match pointer IDs before changing state and release capture on every finish path. |
| 5 | [SheetPile](../../src/layout/sheet-pile.tsx) could stay translated after multi-touch or after `swipe` was disabled. Interruptions and controlled page changes must restore the resting surface. |
| 6 | [Theme and per-control colors](../../src/theme-engine.ts) had identical dark destructive hover and pressed fills, luminous fills with collapsed states, and dark marks below 3:1. Verify distinct states and the matching label or glyph contrast. |
| 7 | The compiled CSS overrode touchdown in highlighted [list rows](../../src/lib/rows.ts) and selected [PillBar](../../src/layout/pill-bar.tsx) items. Verify the computed active color for highlighted items and animated pills. |
| 8 | [Gesture settle CSS](../../src/styles/theme.css) had a duplicate Sheet rule and bypassed motion preferences. Use the named drawer, rubber and swipe-page timings and check reduced motion as well as root motion settings. |
| 9 | The bottom [Sheet](../../src/primitives/sheet.tsx) grabber scrolled out of view, overlapped header controls and could report bogus snap detents. Separate the handle from the scroll body and distinguish a user release from mount, close and programmatic snap changes. |
| 10 | NavPages blocked pinch zoom and started gestures over edge controls. SheetPile moved in the wrong direction in RTL, fought vertical scroll and missed editable or gesture-owning targets. Test sliders, editors, row swipes and horizontal strips. |
| 11 | [AppShell](../../src/layout/app-shell.tsx) retapping a tab chose the outermost pane, ignored other scrollers and did not honor motion preferences. Check nested and hidden panes, tables, virtual lists and ScrollArea. |
| 12 | The [Tauri bridge](../../tauri/) missed several overlay types, treated refusals as dismissals, checked only one layer's overlay preference and retained the first error callback. Check late commit of props, mobile status-bar commands, old API compatibility, and overlapping host-marker mounts. A PillBar in the shell's bottom bar must be measured and advertise a popup only when its action opens one. |
| 13 | [CardCarousel](../../src/components/card-carousel.tsx) pulled the wrong neighbor in RTL, captured before horizontal lock and recomputed direction on every move. Read direction at gesture start and defer capture until the gesture is horizontal. |

### Defects already present in touched files

| Ref. | Finding and follow-up criterion |
|---|---|
| 14a | [Date fields](../../src/components/DateField.tsx) dropped form descriptions, invalid state and required information. Test the actual trigger inside FormField, including focus after validation fails. |
| 14b | A calendar inside the inspector let Escape close the inspector. Test the first Escape while the calendar has focus and the next after focus returns. |
| 14c | Date quick picks could bypass min and max. Test both endpoints of range picks. |
| 15.1 | [CommandPalette](../../src/assemblies/command-palette.tsx) mixed checked and active option states, put a Clear button in the listbox, and lost focus on Clear. Check announcements and restoration to the search input. |
| 15.2 | [RichTextField](../../src/assemblies/RichTextField.tsx) swallowed a reset to previously acknowledged HTML and rendered TipTap too soon for SSR. Test a delayed echo, a subsequent deliberate reset and the server rendering path. |
| 15.3 | [Toolbar](../../src/layout/toolbar.tsx) kept an obsolete tight width after Search closed and recreated its observer every render. Recheck labels at the same container width as tools and text change. |
| 15.4 | [Button hold](../../src/primitives/button.tsx) reused expired event data, could cancel a keyboard hold on pointer leave and dropped progress with `asChild`. Check click event data, independent pointer and key ownership, and progress on the composed button. |
| 15.5 | [Staged table rows](../../src/primitives/table.tsx) mutated shared render-time history and assumed custom row wrappers forwarded all injected props. Verify interrupted rendering and wrappers that render their own row. |
| 15.6 | SheetPile removed the focused head on selection and left rich titles unnamed. Focus the newly opened region and derive its name from the supplied heading. |
| 15.7 | A solid sidebar's accent could turn white against a bright selected fill, reaching only 1.72:1 in the reviewed case. Check the selected indicator separately from base sidebar text and check the count's foreground on its fill. |

### Medium findings and documentation

| Area | Review criterion |
|---|---|
| Touch chrome | Apply the tap and long-press behavior to Ark's visible labels and controls. Keep the browser's link callout in prose and Markdown content. |
| Viewport height | Handle SSR and non-positive viewport measurements without setting the keyboard flag. Skip identical DOM writes when the visual viewport scrolls. |
| Haptics | Coalesce fast detents, skip hidden or programmatic events, and catch failures in both the mapping and the native call. |
| Host detection | Keep mobile detection and platform hints aligned. Verify the Tauri marker and ignore an undefined runtime field. |
| Gesture settle | Cleanup must use the active pace and movement preference. Ignore unrelated transition events, and use matching arm and commit predicates. |
| Custom themes | Carry shape, radii and spot options through a custom background. A default custom selection follows its accent. Keep the darkest calm selection distinguishable. |
| Own colors | A nested explicit scheme overrides inherited dark and system-dark state, including graphic mark states and the fill edge. |
| Sidebar toggle | Measure the inset from the visible control and its rail rather than confusing the coarse-pointer control height with its hit target. |
| Sources and docs | Keyboard-generated clicks report keyboard input. Keep RichTextField in the mobile field table, and list the capabilities for Android Back and Haptics. |

The original review did not inspect the full Heatmap implementation or the full showcase wiring, and it did not include live Android or iOS device testing.

- [Tauri App API](https://v2.tauri.app/reference/javascript/api/namespaceapp/)
- [Tauri core permissions](https://v2.tauri.app/reference/acl/core-permissions/)
- [Tauri haptics capabilities](https://v2.tauri.app/plugin/haptics/)
