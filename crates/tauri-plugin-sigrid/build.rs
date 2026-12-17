// Declares the plugin's base commands, so that Tauri writes a permission for each (`sigrid:allow-…`), and where its
// Android and iOS projects are. Optional desktop shell commands (`sigrid:shell`) live in `permissions/shell.json`.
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
    // Integration tests on Windows link `SetWindowSubclass` from comctl32 v6; an app gets this manifest from tauri-build.
    if std::env::var("CARGO_CFG_TARGET_ENV").as_deref() == Ok("msvc") {
        println!("cargo:rustc-link-arg-tests=/MANIFEST:EMBED");
        println!("cargo:rustc-link-arg-tests=/MANIFESTDEPENDENCY:type='win32' name='Microsoft.Windows.Common-Controls' version='6.0.0.0' processorArchitecture='*' publicKeyToken='6595b64144ccf1df' language='*'");
    }
}
