//! The desktop shell commands of `tauri-plugin-sigrid` (`features = ["shell"]`) on Tauri's mock runtime:
//! capability enforcement (`sigrid:shell`) across local, remote (`127.0.0.1:*`), and secondary windows, plus
//! persisted `window-theme` and `window-material` behaviour.
#![cfg(all(feature = "shell", not(any(target_os = "android", target_os = "ios"))))]

use serde_json::{json, Value};
use std::collections::BTreeMap;
use tauri::{
    ipc::{CallbackFn, InvokeBody},
    test::{get_ipc_response, mock_builder, mock_context, noop_assets, MockRuntime, INVOKE_KEY},
    utils::{
        acl::manifest::{Manifest, PermissionFile},
        config::WindowConfig,
    },
    webview::InvokeRequest,
    App, Manager, WebviewWindowBuilder,
};
use tauri_plugin_sigrid::shell::{
    message, open_main, plugin, Material, Options, DARK_GROUND, LIGHT_GROUND,
};

const PAGE: &str = "http://127.0.0.1:50123/app/?token=x";
const ORIGIN: &str = "http://127.0.0.1:50123";
const LOCAL: &str = if cfg!(any(windows, target_os = "android")) {
    "http://tauri.localhost"
} else {
    "tauri://localhost"
};
const OPAQUE: Material = Material::Opaque {
    dark: DARK_GROUND,
    light: LIGHT_GROUND,
};

const _: fn(&str, &str) = message::tell;

fn commands() -> [(&'static str, Value); 9] {
    [
        ("set_theme", json!({ "theme": "dark", "resolved": "dark" })),
        ("kept_theme", json!({})),
        ("set_glass", json!({ "glass": false })),
        ("kept_glass", json!({})),
        (
            "caption",
            json!({ "x": 1, "y": 0, "width": 46, "height": 32 }),
        ),
        ("ready", json!({})),
        (
            "chrome",
            json!({ "title": "Sigrid", "progress": 40, "badge": 3 }),
        ),
        (
            "notice",
            json!({ "key": "1", "title": "Sigrid", "text": "A job ended." }),
        ),
        ("system_accent", json!({})),
    ]
}

fn app_with(windows: Vec<WindowConfig>) -> App<MockRuntime> {
    let file: PermissionFile =
        serde_json::from_str(include_str!("../permissions/shell.json")).unwrap();
    let acl = BTreeMap::from([("sigrid".to_owned(), Manifest::new(vec![file], None))]);
    let mut context = mock_context(noop_assets());
    *context.runtime_authority_mut() = tauri::runtime_authority!(acl, Default::default());
    context.config_mut().app.windows = windows;
    mock_builder().plugin(plugin()).build(context).unwrap()
}

fn main_config() -> WindowConfig {
    WindowConfig {
        create: false,
        title: "Sigrid".into(),
        ..Default::default()
    }
}

fn app() -> (App<MockRuntime>, tempfile::TempDir) {
    let app = app_with(vec![main_config()]);
    let data = tempfile::tempdir().unwrap();
    open_main(
        app.handle(),
        Options {
            data_dir: Some(data.path().to_owned()),
            material: OPAQUE,
            ..Options::for_app(&app).unwrap()
        },
    )
    .unwrap();
    (app, data)
}

fn remote(urls: &[&str]) -> String {
    json!({
        "identifier": "remote",
        "windows": ["main"],
        "local": false,
        "remote": { "urls": urls },
        "permissions": ["sigrid:shell"],
    })
    .to_string()
}

fn call(
    app: &App<MockRuntime>,
    label: &str,
    url: &str,
    command: &str,
    arguments: Value,
) -> Result<Value, String> {
    let request = InvokeRequest {
        cmd: format!("plugin:sigrid|{command}"),
        callback: CallbackFn(0),
        error: CallbackFn(1),
        url: url.parse().unwrap(),
        body: InvokeBody::Json(arguments),
        headers: Default::default(),
        invoke_key: INVOKE_KEY.to_string(),
    };
    get_ipc_response(&app.get_webview_window(label).unwrap(), request)
        .map(|answer| answer.deserialize().unwrap())
        .map_err(|error| error.to_string())
}

fn assert_allowed(app: &App<MockRuntime>, url: &str) {
    for (command, arguments) in commands() {
        let answer = call(app, "main", url, command, arguments);
        assert!(answer.is_ok(), "{command} from {url}: {answer:?}");
    }
}

fn assert_refused(app: &App<MockRuntime>, url: &str) {
    for (command, arguments) in commands() {
        let refused = call(app, "main", url, command, arguments).unwrap_err();
        assert!(
            refused.contains("not allowed"),
            "{command} from {url}: {refused}"
        );
    }
}

#[test]
fn without_a_capability_no_page_reaches_the_commands() {
    let (app, _data) = app();
    for url in [PAGE, ORIGIN, LOCAL] {
        assert_refused(&app, url);
    }
}

#[test]
fn a_remote_capability_with_any_port_gives_the_commands_to_that_host_alone() {
    let (app, _data) = app();
    app.add_capability(remote(&["http://127.0.0.1:*"])).unwrap();
    for url in [PAGE, ORIGIN, "http://127.0.0.1:1/", "http://127.0.0.1/"] {
        assert_allowed(&app, url);
    }
    for url in [
        "http://localhost:50123/",
        "http://127.0.0.2:50123/",
        "http://127.0.0.1.evil.test:50123/",
        "http://evil.test/?http://127.0.0.1:50123",
        "https://127.0.0.1:50123/",
        LOCAL,
    ] {
        assert_refused(&app, url);
    }
}

#[test]
fn a_remote_capability_with_one_port_is_for_that_port() {
    let (app, _data) = app();
    app.add_capability(remote(&[ORIGIN])).unwrap();
    for url in [PAGE, ORIGIN] {
        assert_allowed(&app, url);
    }
    assert_refused(&app, "http://127.0.0.1:50124/app/");
}

#[test]
fn a_local_capability_is_for_the_embedded_page() {
    let (app, _data) = app();
    let local = json!({
        "identifier": "local",
        "windows": ["main"],
        "permissions": ["sigrid:shell"],
    });
    app.add_capability(local.to_string()).unwrap();
    assert_allowed(&app, LOCAL);
    assert_refused(&app, PAGE);
}

#[test]
fn the_theme_the_page_chose_is_kept_for_the_next_start() {
    let (app, data) = app();
    app.add_capability(remote(&["http://127.0.0.1:*"])).unwrap();
    let set = |arguments| call(&app, "main", PAGE, "set_theme", arguments);
    let said = || call(&app, "main", PAGE, "kept_theme", json!({})).unwrap();
    let kept = || std::fs::read_to_string(data.path().join("window-theme")).unwrap();
    assert_eq!(said(), Value::Null);
    set(json!({ "theme": "light" })).unwrap();
    assert_eq!((kept(), said()), ("light".into(), json!("light")));
    set(json!({ "theme": "system", "resolved": "dark" })).unwrap();
    assert_eq!((kept(), said()), ("system".into(), json!("system")));
    let unknown = set(json!({ "theme": "purple" })).unwrap_err();
    assert!(unknown.contains("unknown window theme"), "{unknown}");
    assert_eq!(kept(), "system");
}

#[test]
fn glass_the_page_chose_is_kept_for_the_next_start_and_said_back() {
    let (app, data) = app();
    app.add_capability(remote(&["http://127.0.0.1:*"])).unwrap();
    let set = |glass| call(&app, "main", PAGE, "set_glass", json!({ "glass": glass }));
    let said = || call(&app, "main", PAGE, "kept_glass", json!({})).unwrap();
    let kept = || std::fs::read_to_string(data.path().join("window-material")).unwrap();
    assert_eq!(said(), json!(false));
    assert!(!data.path().join("window-material").exists());
    set(true).unwrap();
    assert_eq!((kept(), said()), ("glass".into(), json!(true)));
    call(
        &app,
        "main",
        PAGE,
        "set_theme",
        json!({ "theme": "light", "resolved": "light" }),
    )
    .unwrap();
    assert_eq!(said(), json!(true));
    set(false).unwrap();
    assert_eq!((kept(), said()), ("solid".into(), json!(false)));
    let wrong = call(&app, "main", PAGE, "set_glass", json!({ "glass": "yes" })).unwrap_err();
    assert!(wrong.contains("glass"), "{wrong}");
    assert_eq!(kept(), "solid");
}

#[test]
fn the_window_opens_with_the_glass_kept_or_else_the_apps_default() {
    for (file, default, glass) in [
        (None, true, true),
        (None, false, false),
        (Some("glass"), false, true),
        (Some("solid"), true, false),
        (Some("garbage"), true, true),
    ] {
        let app = app_with(vec![main_config()]);
        let data = tempfile::tempdir().unwrap();
        if let Some(word) = file {
            std::fs::write(data.path().join("window-material"), word).unwrap();
        }
        let options = Options {
            data_dir: Some(data.path().to_owned()),
            glass: default,
            ..Options::for_app(&app).unwrap()
        };
        open_main(app.handle(), options).unwrap();
        app.add_capability(remote(&[ORIGIN])).unwrap();
        let said = call(&app, "main", PAGE, "kept_glass", json!({}));
        assert_eq!(said, Ok(json!(glass)), "{file:?}, default {default}");
    }
}

#[test]
fn an_acrylic_window_is_glass_whatever_the_choice() {
    let app = app_with(vec![main_config()]);
    let data = tempfile::tempdir().unwrap();
    let options = Options {
        data_dir: Some(data.path().to_owned()),
        material: Material::Acrylic,
        ..Options::for_app(&app).unwrap()
    };
    open_main(app.handle(), options).unwrap();
    app.add_capability(remote(&[ORIGIN])).unwrap();
    call(&app, "main", PAGE, "set_glass", json!({ "glass": false })).unwrap();
    assert_eq!(
        std::fs::read_to_string(data.path().join("window-material")).unwrap(),
        "solid"
    );
    assert_eq!(
        call(&app, "main", PAGE, "kept_glass", json!({})),
        Ok(json!(true))
    );
}

#[test]
fn the_options_start_from_the_main_window_of_the_apps_config() {
    let options = Options::for_app(&app_with(vec![main_config()])).unwrap();
    assert_eq!(options.window, main_config());
    assert_eq!(options.material, OPAQUE);
    assert!(!options.glass);
    assert!(!options.background);
    assert!((options.before_reload)(None));
    let other = WindowConfig {
        label: "other".into(),
        ..main_config()
    };
    assert!(Options::for_app(&app_with(vec![other])).is_err());
}

#[test]
fn the_commands_work_without_a_data_folder() {
    let app = app_with(vec![main_config()]);
    let options = Options {
        data_dir: None,
        material: OPAQUE,
        ..Options::for_app(&app).unwrap()
    };
    open_main(app.handle(), options).unwrap();
    app.add_capability(remote(&[ORIGIN])).unwrap();
    assert_allowed(&app, PAGE);
    let kept = call(&app, "main", PAGE, "kept_theme", json!({}));
    assert_eq!(kept, Ok(Value::Null));
}

#[test]
fn another_window_has_none_of_the_commands() {
    let (app, _data) = app();
    let any = json!({
        "identifier": "any",
        "windows": ["*"],
        "permissions": ["sigrid:shell"],
    });
    app.add_capability(any.to_string()).unwrap();
    WebviewWindowBuilder::new(&app, "other", Default::default())
        .build()
        .unwrap();
    for (command, arguments) in commands() {
        let refused = call(&app, "other", LOCAL, command, arguments).unwrap_err();
        assert!(refused.contains("not sigrid's shell window"), "{refused}");
    }
}
