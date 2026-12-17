use serde::{de::DeserializeOwned, Deserialize};
use tauri::{
    plugin::{PluginApi, PluginHandle},
    AppHandle, Runtime,
};

use crate::{BarStyle, Insets, Result, SharePayload};

#[cfg(target_os = "android")]
const PLUGIN_IDENTIFIER: &str = "app.sigrid.plugin";

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_sigrid);

/// Registers the Kotlin or the Swift class, which reads the plugin's configuration itself.
pub fn init<R: Runtime, C: DeserializeOwned>(
    _app: &AppHandle<R>,
    api: PluginApi<R, C>,
) -> Result<Sigrid<R>> {
    #[cfg(target_os = "android")]
    let handle = api.register_android_plugin(PLUGIN_IDENTIFIER, "SigridPlugin")?;
    #[cfg(target_os = "ios")]
    let handle = api.register_ios_plugin(init_plugin_sigrid)?;
    Ok(Sigrid(handle))
}

/// The plugin on a phone: every call goes to the Android or the iOS side.
pub struct Sigrid<R: Runtime>(PluginHandle<R>);

#[derive(Deserialize)]
struct Accent {
    value: Option<String>,
}

impl<R: Runtime> Sigrid<R> {
    /// Tints the status and navigation bars' icons for the scheme, and paints the ground behind them.
    pub fn set_system_bars(&self, style: BarStyle) -> Result<()> {
        Ok(self.0.run_mobile_plugin("setSystemBars", style)?)
    }

    /// Lets go of a first frame held by `holdFirstFrame`. Nothing to do when none is held.
    pub fn app_ready(&self) -> Result<()> {
        Ok(self.0.run_mobile_plugin("appReady", ())?)
    }

    /// Android 12 and later: the accent of the wallpaper's colours. Earlier Android and iOS: `None`.
    pub fn system_accent(&self) -> Result<Option<String>> {
        Ok(self
            .0
            .run_mobile_plugin::<Accent>("getSystemAccent", ())?
            .value)
    }

    /// Opens the share sheet and answers once it is on screen.
    pub fn share(&self, payload: SharePayload) -> Result<()> {
        Ok(self.0.run_mobile_plugin("share", payload)?)
    }

    /// The insets in CSS pixels. On Android this also writes them on the page.
    pub fn insets(&self) -> Result<Insets> {
        Ok(self.0.run_mobile_plugin("getInsets", ())?)
    }
}
