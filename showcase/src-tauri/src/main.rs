// Prevents an extra console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::env::temp_dir;
use tauri::Manager;
use tauri_plugin_sigrid::shell::{
    message, on_run_event, open_main, show_main,
    single_instance::{launch, Launch},
    Material, Options, DARK_GROUND, LIGHT_GROUND,
};

fn main() {
    let data = temp_dir().join("sigrid-showcase");
    let first = match launch(&data, false) {
        Ok(Launch::First(instance)) => Some(instance),
        Ok(Launch::Running) => return,
        Ok(Launch::Closing) => {
            message::tell(
                "Sigrid Showcase",
                "Sigrid Showcase is still closing. Try again in a moment.",
            );
            return;
        }
        Err(error) => {
            eprintln!("sigrid-showcase: single-instance disabled: {error}");
            None
        }
    };

    let app = tauri::Builder::default()
        .plugin(tauri_plugin_sigrid::init())
        .setup(move |app| {
            let dir = app.path().app_data_dir().unwrap_or(data);
            open_main(
                app.handle(),
                Options {
                    data_dir: Some(dir),
                    material: Material::Mica {
                        dark: DARK_GROUND,
                        light: LIGHT_GROUND,
                    },
                    ..Options::for_app(app)?
                },
            )?;
            if let Some(first) = first {
                let handle = app.handle().clone();
                first.on_raise(move || show_main(&handle));
            }
            Ok(())
        })
        .build(tauri::generate_context!());

    match app {
        Ok(app) => app.run(on_run_event),
        Err(error) => {
            message::tell(
                "Sigrid Showcase",
                &format!("Sigrid Showcase could not start.\n\n{error}"),
            );
            std::process::exit(1);
        }
    }
}
