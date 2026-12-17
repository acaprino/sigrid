use tauri::{command, AppHandle, Runtime, WebviewWindow};

use crate::{BarStyle, BarTheme, Insets, Result, SharePayload, SigridExt};

/// The scheme and the ground of the page, for the system's bars. Checked on every platform; a computer has no bars.
#[command]
pub(crate) async fn set_system_bars<R: Runtime>(
    app: AppHandle<R>,
    theme: BarTheme,
    background: Option<String>,
) -> Result<()> {
    app.sigrid()
        .set_system_bars(BarStyle::new(theme, background)?)
}

/// The page has painted its first frame.
#[command]
pub(crate) async fn app_ready<R: Runtime>(window: WebviewWindow<R>) -> Result<()> {
    // A window created hidden (`"visible": false`, so that no white frame flashes) is shown now, and takes the
    // focus a window shown at launch would have had. A window already in sight is left alone.
    #[cfg(desktop)]
    if !window.is_visible()? {
        window.show()?;
        window.set_focus()?;
    }
    window.sigrid().app_ready()
}

/// The system's accent colour as `#rrggbb`, `null` where the system has none to give.
#[command]
pub(crate) async fn get_system_accent<R: Runtime>(app: AppHandle<R>) -> Result<Option<String>> {
    app.sigrid().system_accent()
}

/// Opens the system's share sheet. Answers once the sheet is handed over, not when the person has chosen.
#[command]
pub(crate) async fn share<R: Runtime>(
    app: AppHandle<R>,
    text: Option<String>,
    title: Option<String>,
    url: Option<String>,
    files: Option<Vec<String>>,
    mime_type: Option<String>,
) -> Result<()> {
    let payload = SharePayload {
        text,
        title,
        url,
        files: files.unwrap_or_default(),
        mime_type,
    }
    .checked()?;
    app.sigrid().share(payload)
}

/// The room the system's bars, a notch and the keyboard take. On Android it is also written on the page.
#[command]
pub(crate) async fn get_insets<R: Runtime>(app: AppHandle<R>) -> Result<Insets> {
    app.sigrid().insets()
}
