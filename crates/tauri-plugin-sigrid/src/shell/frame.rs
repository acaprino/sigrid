//! Route native window callbacks through the existing Tauri event loop and IPC.
pub(crate) use super::native::SnapLayouts;
use super::native::WindowExt;
use tauri::{Emitter, Runtime, WebviewWindow};

#[derive(Clone, serde::Serialize)]
struct Caption {
    hover: bool,
    pressed: bool,
}

pub(crate) fn install_snap_layouts<R: Runtime>(
    window: &WebviewWindow<R>,
) -> tauri::Result<SnapLayouts> {
    let target = window.clone();
    let runner = window.clone();
    Ok(window.snap_layouts(
        move |hover, pressed| {
            let _ = target.emit_to(
                target.label(),
                "caption-maximize",
                Caption { hover, pressed },
            );
        },
        move |job| {
            let _ = runner.run_on_main_thread(job);
        },
    )?)
}

pub(crate) fn install_reload_menu<R: Runtime>(
    window: &WebviewWindow<R>,
    label: &str,
    on_reload: impl Fn() + Send + Sync + 'static,
) -> tauri::Result<()> {
    let target = window.clone();
    let label = label.to_owned();
    window.run_on_main_thread(move || {
        if let Err(error) = target.install_reload_menu(&label, on_reload) {
            eprintln!("tauri-plugin-sigrid: reload menu: {error}");
        }
    })
}

/// Optional application callback installed before `open_main`. Each replacement window
/// gets its own subscription, including after WebView2 recovery.
pub struct SessionHandler(std::sync::Arc<dyn Fn(super::native::session::Event) + Send + Sync>);

impl SessionHandler {
    /// Register the resulting value with the Tauri manager before opening the main window.
    pub fn new(handler: impl Fn(super::native::session::Event) + Send + Sync + 'static) -> Self {
        Self(std::sync::Arc::new(handler))
    }
}

pub(crate) fn watch_session<R: Runtime>(window: &WebviewWindow<R>) -> tauri::Result<()> {
    use super::native::session::{watch, Coverage};
    use tauri::Manager;
    if let Some(handler) = window.try_state::<SessionHandler>() {
        let callback = handler.0.clone();
        let target = window.clone();
        window.run_on_main_thread(move || match watch(&target, move |event| callback(event)) {
            Ok(Coverage::MainWindow) => {
                eprintln!("tauri-plugin-sigrid: session events available only on the main window")
            }
            Err(error) => eprintln!("tauri-plugin-sigrid: session events: {error}"),
            _ => {}
        })?;
    }
    Ok(())
}
