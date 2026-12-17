use serde::{ser::Serializer, Serialize};

/// What a command of the plugin answers.
pub type Result<T> = std::result::Result<T, Error>;

/// Why a command of the plugin failed. The page receives it as a sentence.
#[derive(Debug, thiserror::Error)]
pub enum Error {
    /// The page sent something the command does not accept: nothing reaches the system.
    #[error("{0}")]
    InvalidArgument(&'static str),
    /// The command has nothing to do on this platform (a share sheet on a computer).
    #[error("{0} is not available on this platform")]
    Unsupported(&'static str),
    /// The window or the app refused.
    #[error(transparent)]
    Tauri(#[from] tauri::Error),
    /// The Android or iOS side refused, or its answer could not be read.
    #[cfg(mobile)]
    #[error(transparent)]
    PluginInvoke(#[from] tauri::plugin::mobile::PluginInvokeError),
}

impl Serialize for Error {
    fn serialize<S: Serializer>(&self, serializer: S) -> std::result::Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}
