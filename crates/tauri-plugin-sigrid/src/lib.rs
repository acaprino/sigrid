//! The native side of the Sigrid toolkit for Tauri 2. The page side is `@acaprino/sigrid/tauri`, whose
//! `SIGRID_PLUGIN` names the commands below.
//!
//! - `set_system_bars`: the status and navigation bars of a phone take the scheme and the ground of the page.
//! - `app_ready`: the first frame is painted, so a hidden desktop window is shown and a phone's held first frame
//!   is let go.
//! - `get_system_accent`: the system's accent colour as `#rrggbb`, `null` where the system has none to give.
//! - `share`: the system's share sheet with text, a link and files; it answers once the sheet is handed over.
//! - `get_insets`: the room the system's bars, a notch and the keyboard take, in CSS pixels. On Android the plugin
//!   also owns them: the page is drawn edge to edge, the keyboard resizes it, and `--safe-top|right|bottom|left` are
//!   written on the page, where the toolkit's stylesheet reads them before `env(safe-area-inset-*)`.
//!
//! ```ignore
//! tauri::Builder::default().plugin(tauri_plugin_sigrid::init())
//! ```
//!
//! with the permission `sigrid:default` in the app's capability, and optionally in `tauri.conf.json`:
//!
//! ```json
//! { "plugins": { "sigrid": { "insets": "edge", "holdFirstFrame": true, "holdTimeoutMs": 3000 } } }
//! ```

use tauri::{
    plugin::{Builder, TauriPlugin},
    Manager, Runtime,
};

mod commands;
#[cfg(desktop)]
mod desktop;
mod error;
#[cfg(mobile)]
mod mobile;
mod models;

#[cfg(desktop)]
pub use desktop::Sigrid;
pub use error::{Error, Result};
#[cfg(mobile)]
pub use mobile::Sigrid;
pub use models::{BarStyle, BarTheme, Config, Insets, InsetsMode, SharePayload};

/// Access to the plugin from Rust: `app.sigrid()`.
pub trait SigridExt<R: Runtime> {
    /// The plugin's own API, as the commands call it.
    fn sigrid(&self) -> &Sigrid<R>;
}

impl<R: Runtime, T: Manager<R>> SigridExt<R> for T {
    fn sigrid(&self) -> &Sigrid<R> {
        self.state::<Sigrid<R>>().inner()
    }
}

/// The plugin. Its configuration (`plugins.sigrid` in `tauri.conf.json`) is optional.
pub fn init<R: Runtime>() -> TauriPlugin<R, Option<Config>> {
    let builder =
        Builder::<R, Option<Config>>::new("sigrid").invoke_handler(tauri::generate_handler![
            commands::set_system_bars,
            commands::app_ready,
            commands::get_system_accent,
            commands::share,
            commands::get_insets,
        ]);
    // A page that loads after the insets were last written asks for them again: Android only, where the plugin owns
    // them (on iOS and on a computer the webview fills `env(safe-area-inset-*)` itself).
    #[cfg(target_os = "android")]
    let builder = builder.js_init_script(include_str!("insets.js").to_string());
    builder
        .setup(|app, api| {
            #[cfg(mobile)]
            let sigrid = mobile::init(app, api)?;
            #[cfg(desktop)]
            let sigrid = desktop::init(app, api)?;
            app.manage(sigrid);
            Ok(())
        })
        .build()
}
