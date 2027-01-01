---
name: sigrid-native
description: Make a React app using @acaprino/sigrid look and behave like a native app inside Tauri 2 on Windows, macOS, Linux, Android and iOS. Wire the window, system bars, safe areas, menus, share sheet and the toolkit's native plugin.
---

# Make a Sigrid app native in Tauri

Read the project's instructions and the installed `@acaprino/sigrid/AGENTS.md`, then “An app in a window of its own”
in `docs/patterns.md` and `docs/mobile.md` under the same package root. The work spans the page (`src/`) and the
native side (`src-tauri/`) of one app. A native feel comes from **both** behaviour and 96 DPI visual craft
(“Native-First GUI Craft” in `DESIGN.md`): OS-hinted `SYSTEM_FONT` (`Segoe UI Variable` on Windows, `SF Pro` on
macOS/iOS, `0em` UI tracking `<= 16px`), icons drawn for their size at full `opacity-100` (`OMAKASE_ICONS`,
`FLUENT_ICONS` and `CARBON_ICONS` have a drawing for 16px; a set with one drawing is resized), unmistakable pane separation and integer zoom (avoid multiplying WebView zoom into fractional values
like `1.1` that smear 1px hairlines and 16px icons). The look stays the app's theme on every system: use
`sigrid-theme` for it and `sigrid` for screens, and write no CSS, class or per-system component.

Test Alt and function keys against the native menu. When the OS reserves Alt, configure `ActionLauncher.peekKey` and keep the visible Matrix switch. Check focus after window blur.
See “Paired choices and quick launch” in the installed `docs/patterns.md` when available.

Use “How to apply the rules” in the installed `DESIGN.md`. Keep the theme's typographic roles
and the person's motion settings on every platform. Use `docs/motion.md` for reduced motion.
Read frame width for layout. A coarse pointer sets touch targets and text at any width.
`usePhone()` requires both a narrow viewport and a coarse pointer.
Follow “Reading and copying text” in the installed `docs/reference.md`. Test copying a name or
ID from content and the inspector. Preserve window dragging and control gestures. Avoid global
selection overrides. Try a shortened name by touch and keyboard and check 16px fields on touch
at default zoom. Distinguish device tests from browser emulation.

For a Sigrid Canvas handoff, use `sigrid-canvas` and follow the installed `docs/design-canvas.md` when available.
Compare the example at phone and desktop sizes. Verify window controls, safe areas,
insets and touch in the Tauri host. Keep preview results separate from device evidence.

## The native skeleton

This skill wires the page and adds the toolkit's own plugin. The rest of the native side (`src-tauri`, its config and
capabilities, `tauri-plugin-haptics`, the Android and iOS targets) is the `tauri-app-builder` plugin's, with its
`--ui sigrid` profile. The two are separate plugins and neither needs the other: a Sigrid app in a browser uses none
of this. When the task needs that skeleton and the host has no `tauri-app-builder`, say so and give its install
(in Claude Code, `/plugin marketplace add acaprino/tauri-app-builder` and
`/plugin install tauri-app-builder@tauri-app-builder`), or do the steps below by hand in an existing `src-tauri`.

## Look up the installed API

```bash
npm exec --no -- sigrid-catalog TauriNative useWindowState useWindowControls withStandardMenus
npm exec --no -- sigrid-catalog createNativeShare useSystemAccent SIGRID_PLUGIN TAURI_PERMISSIONS
npm exec --no -- sigrid-catalog useCloseGuard useNativeFileDrop useDeepLinks createNativeNotifications createNativeUpdater
```

A name the installed catalogue lacks is not in that version. Say so and use what the version has.

## Wire the host

1. Mount one `<TauriNative />` at the app root, inside its providers. It marks the root, and the toolkit's parts
   answer the marks themselves: the arrow cursor on controls, pictures and links that are not dragged out, no page
   zoom, no fill left lit after a tap, a quiet title bar in an inactive window. It loads nothing in a browser.
2. Change place as a program does (R15, “The screen before its data” in the installed `docs/patterns.md`). Import
   every screen and hold them in `Places` (`sigrid-catalog Places`), as the children of `AppWindow` when the app uses
   `@acaprino/sigrid/shell`. With six places or more, or places with counts, put them in its sidebar with
   `placesIn="sidebar"` when the installed catalogue has it. Never send the WebView to another document to change place, and never load a screen
   with `React.lazy`: the bundle is on the disk, so a chunk only adds a blank frame. What a screen asks of the native
   side (an `invoke`, a file) fills a `Loading` of `Skeleton` shapes in its region, and the app keeps the answer
   outside the screen so that coming back asks nothing again.
3. For a desktop window use `AppShell desktop`, `useDesktopGuard()` and a `TitleBar` with `DRAG_REGION`. On Windows
   and Linux set `"decorations": false` and render `WindowControls` from `useWindowControls`. On macOS keep the
   system's buttons (`"titleBarStyle": "Overlay"`, `"hiddenTitle": true`), render no `WindowControls` and pass
   `windowState={{ systemButtons: 'overlay' }}`, which keeps their room free at the start of the bar.
4. Pass `nativeMenu` to mirror the app's commands into the system's menu bar. On macOS the App, Edit and Window
   menus are added for it, so the system's own shortcuts work. Keep the app's commands in `CommandsProvider`.
5. Add the toolkit's native plugin instead of writing native code. Take `tauri-plugin-sigrid` by git at the tag of
   the installed toolkit, register `tauri_plugin_sigrid::init()`, grant `sigrid:default`, and pass `plugin` to
   `TauriNative`. It owns the system bars, the safe areas and the keyboard on Android, and the first frame. With
   `ready`, create the desktop window with `"visible": false`. Keep `viewport-fit=cover` in the viewport meta. An app
   that already has an insets owner in its activity sets `"insets": "off"` under `plugins.sigrid` or removes its own.
6. Share with `createNativeShare({ command: SIGRID_PLUGIN.share })`. Read the system's colour with
   `useSystemAccent({ command: SIGRID_PLUGIN.accent })` only where the app offers to follow it.
7. Grant only what the app calls. Copy the groups it uses from `TAURI_PERMISSIONS` into the window's capability,
   and register the Tauri plugin each group names.
8. Add a close guard, file drop, deep links, notifications or the updater only when the task asks for them. Send
   failures to one `onError`. Keep unresolved failures in `Note` and use `Toasts` for passing results.
   When an AI agent generates interactive UI inside
   a Tauri WebView, render it declaratively through `@acaprino/sigrid/generative` (`GenerativeSurface` or
   `generativePlugin`). Set `actions` with explicit intent names, payload checks and host-owned confirmation text.
   Map each allowed intent to a fixed command. Recheck authorization and payloads in Rust. Never dispatch
   a model-supplied command name or rely on the model to set `destructive`.

Follow “Feedback and overlays” in `docs/screen-rules.md`. Keep `Drawer` for navigation and a bottom
`Sheet` for a short phone task. Check Android Back dismisses only the top layer and leaves the task
intact. Keep permission requests in `PermissionRequest` and sensitive or irreversible decisions in `ConfirmDialog`.

On a phone, take three behaviours from the toolkit and write none of them in the app, where the installed catalogue
has them (`sigrid-catalog ScrollArea ItemGroup PillBar`): pull to refresh is `ScrollArea onRefresh`, a list in groups
settles on the start of a group with `ItemGroup settle`, and the frame fades its content before a `PillBar` in
`AppShell bottomBar` by itself. The installed `docs/mobile.md` lists the rest of what the toolkit does on a phone.

Editing `src-tauri` and installing the dependencies the task names is in scope. Ask before signing, publishing or
changing a bundle identifier, and before replacing native code the app already has.

## Verify

For opt-in details, resize a desktop pane and rotate a phone while editing. Verify focus, draft
values and visible recovery. Check 44px secondary actions on touch and mixed-input devices.
Use “Summaries and secondary actions” in the installed `docs/patterns.md` as the reference.
Switch themes while editing. Respect the component's explicit visibility settings on every platform.

For “Direct manipulation” in the installed `docs/patterns.md`, scroll from outside the table checks,
drag a slider to both edges and verify its value stays readable. With a bottom pane, check that the
compact title clears the safe area, the workspace responds to touch and Back returns to the opener.

Build the page and run the installed `docs/checks.md` commands, or `sigrid-audit` for a combined report. Open the
app in a browser as well: every native part must do nothing there. On each system the app ships to, check 100% (96 DPI) desktop rendering crispness (type hinting, 16px icons, pane dividers, bordered search inputs and integer WebView zoom), the window bar active and inactive, maximized and full screen, the system's menu and shortcuts, the bars and the
keyboard on a phone, Android Back, and the share sheet. Press each place twice, there and back: the next screen
is drawn in the frame of the press, and a draft, a selection and the scroll are still there on return. Where the
installed version has them, `sigrid-check` reports `screen-first` and `sigrid-look` measures `place-blank`,
`place-late`, `place-shift` and `place-kept` on the page in a browser. Report what ran, and name every system and device state
that was not run as unverified.
