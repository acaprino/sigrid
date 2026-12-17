use serde::de::DeserializeOwned;
use tauri::{plugin::PluginApi, AppHandle, Runtime};

use crate::{BarStyle, Error, Insets, Result, SharePayload};

pub fn init<R: Runtime, C: DeserializeOwned>(
    app: &AppHandle<R>,
    _api: PluginApi<R, C>,
) -> Result<Sigrid<R>> {
    Ok(Sigrid(app.clone()))
}

/// The plugin on a computer, where the window is the app's and the system's bars are not: the page side already
/// drives the window through Tauri's own API, so most of this is nothing to do.
pub struct Sigrid<R: Runtime>(#[allow(dead_code)] AppHandle<R>);

impl<R: Runtime> Sigrid<R> {
    /// A computer has no status or navigation bar to tint.
    pub fn set_system_bars(&self, _style: BarStyle) -> Result<()> {
        Ok(())
    }

    /// Nothing is held on a computer beyond the hidden window, which the command shows.
    pub fn app_ready(&self) -> Result<()> {
        Ok(())
    }

    /// Reads the desktop OS accent colour when the `shell` feature is enabled; `None` otherwise.
    pub fn system_accent(&self) -> Result<Option<String>> {
        #[cfg(feature = "shell")]
        {
            Ok(crate::shell::system_accent())
        }
        #[cfg(not(feature = "shell"))]
        {
            Ok(None)
        }
    }

    /// A computer has no share sheet here: the page side uses the webview's own, where there is one.
    pub fn share(&self, _payload: SharePayload) -> Result<()> {
        Err(Error::Unsupported("the share sheet"))
    }

    /// A window on a computer keeps no room for the system.
    pub fn insets(&self) -> Result<Insets> {
        Ok(Insets::default())
    }
}
