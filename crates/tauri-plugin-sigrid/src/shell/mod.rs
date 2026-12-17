//! Optional desktop shell (`features = ["shell"]` on desktop targets), paired with `@acaprino/sigrid/shell`.
//!
//! Opens and watches the main window: its material (opaque, Acrylic, Mica, Tabbed) and theme, Windows 11 Snap Layouts
//! over the HTML maximize button, system-menu "Reload interface", navigation and browser-accelerator guard, WebView2
//! crash/unresponsive recovery, saved window placement (`window.json`), desktop notices and single-instance signalling.

mod frame;
mod guard;
pub(crate) mod main_window;
pub mod native;
mod notice;
mod recovery;
mod theme;
mod window_state;

pub use frame::SessionHandler;
pub use guard::Origins;
pub use main_window::{on_run_event, open_main, plugin, show_main, Options};
use native::write_atomically;
pub use native::{message, single_instance, system_accent};
pub use recovery::ProcessFailure;
pub use theme::{browser_args, Material, DARK_GROUND, LIGHT_GROUND};

#[cfg(test)]
mod tests {
    use std::{fs, path::Path};

    /// The names in a folder, sorted.
    pub(crate) fn names_in(dir: &Path) -> Vec<String> {
        let mut names: Vec<String> = fs::read_dir(dir)
            .unwrap()
            .map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned())
            .collect();
        names.sort();
        names
    }
}
