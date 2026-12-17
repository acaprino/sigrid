// Declares the plugin's commands, so that Tauri writes a permission for each (`sigrid:allow-…`), and where its
// Android and iOS projects are.
const COMMANDS: &[&str] = &[
    "set_system_bars",
    "app_ready",
    "get_system_accent",
    "share",
    "get_insets",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .ios_path("ios")
        .build();
}
