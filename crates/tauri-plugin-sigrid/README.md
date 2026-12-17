# tauri-plugin-sigrid

The native side of [Sigrid](../../README.md) for Tauri 2. The page side is `@acaprino/sigrid/tauri`; this crate is what
an app used to write by hand in `src-tauri`, in `MainActivity.kt` and in a Swift bridge.

| Command | Computer | Android | iOS |
|---|---|---|---|
| `set_system_bars` | Checked, nothing to tint | Icons of the status and navigation bars, ground behind them | Scheme of the status bar, ground behind the page |
| `app_ready` | Shows a window created hidden, and gives it the focus | Lifts the cover of a held first frame | Lifts the launch screen of a held first frame |
| `get_system_accent` | DWM `AccentColor` on Windows with `features = ["shell"]`, else `null` | The accent of the wallpaper's colours (Android 12 and later), else `null` | `null` |
| `share` | Refused: the page side uses the webview's own share | The share sheet with text, a link and files | The share sheet with text, a link and files, a popover on an iPad |
| `get_insets` | Zero | The bars, a notch and the keyboard, in CSS pixels | The safe area and the keyboard |

On Android the plugin also owns the insets: the page is drawn edge to edge, the keyboard resizes it, and
`--safe-top`, `--safe-right`, `--safe-bottom` and `--safe-left` are written on the page, where Sigrid's stylesheet
reads them before `env(safe-area-inset-*)`. On iOS the page does not rubber-band as a whole and a long press on a
link opens no web preview. Where the app holds a scheme of its own, the status bar takes it and the page still
reads the system's in `prefers-color-scheme`, so the app can go back to following the system. The page needs
`viewport-fit=cover` in its viewport to reach the edges of the screen.

## Use it

`src-tauri/Cargo.toml`, at the tag of the toolkit the app installs:

```toml
tauri-plugin-sigrid = { git = "https://github.com/acaprino/sigrid", tag = "v<version>" }
```

`src-tauri/src/lib.rs`:

```rust
tauri::Builder::default().plugin(tauri_plugin_sigrid::init())
```

The capability of the window takes `sigrid:default`. On the page:

```tsx
import { SIGRID_PLUGIN, TauriNative, createNativeShare, useSystemAccent } from '@acaprino/sigrid/tauri'

<TauriNative plugin ready />
const share = createNativeShare({ command: SIGRID_PLUGIN.share })
const accent = useSystemAccent({ command: SIGRID_PLUGIN.accent })
```

## Optional desktop shell (`features = ["shell"]`)

Desktop apps using `@acaprino/sigrid/shell` (`defineApp`, `startApp`, `AppWindow`, `ScreenBoundary`, `useLook`,
`useGlass`, `useWindow`, `useNotify`, `useNotices`) enable the optional `shell` feature:

```toml
tauri-plugin-sigrid = { git = "https://github.com/acaprino/sigrid", tag = "v<version>", features = ["shell"] }
```

Grant `sigrid:shell` in the main window's capability and open the window from `setup` via `tauri_plugin_sigrid::shell`:

```rust
use tauri_plugin_sigrid::shell::{on_run_event, open_main, Material, Options, DARK_GROUND, LIGHT_GROUND};

tauri::Builder::default()
    .plugin(tauri_plugin_sigrid::init())
    .setup(|app| {
        open_main(
            app.handle(),
            Options {
                material: Material::Mica { dark: DARK_GROUND, light: LIGHT_GROUND },
                ..Options::for_app(app)?
            },
        )
    })
    .run(on_run_event);
```

When `shell` is not enabled, mobile and standard desktop builds compile zero extra dependencies.

## Configuration

Optional, in `tauri.conf.json`:

```json
{ "plugins": { "sigrid": { "insets": "edge", "holdFirstFrame": true, "holdTimeoutMs": 3000 } } }
```

| Key | Values | Default |
|---|---|---|
| `insets` | `edge`: the page under the bars, kept clear with `--safe-*`. `padded`: the native view padded, the page sees no inset. `off`: an owner of the app's own | `edge` |
| `holdFirstFrame` | On a phone, keep the launch background over the page until `app_ready` | `false` |
| `holdTimeoutMs` | How long a held first frame waits before it is lifted anyway | `3000` |

An app that already has an insets owner in its activity sets `"insets": "off"`, or removes its own.

## What is checked, and how

- The Rust side, at every change of the crate (`.github/workflows/crate.yml`): `cargo fmt`, `cargo clippy` and
  `cargo test` on Linux, and `cargo check` for the Android target. What reaches the system is checked before it
  leaves Rust: a scheme, an opaque `#rrggbb`, a share that has something in it, absolute paths, a well-formed type.
- The Kotlin and Swift sides are built by no workflow (no Android SDK, no Xcode there), and neither has an automated
  test on a device. Try the bars, the keyboard, a held first frame and the share sheet on a phone when the plugin or
  Tauri changes.

`share` hands a file of the app to the app the person chooses: grant `sigrid:allow-share` only to a window whose page
is the app's own.
