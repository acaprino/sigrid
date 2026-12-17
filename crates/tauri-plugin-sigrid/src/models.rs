use serde::{Deserialize, Serialize};

use crate::{Error, Result};

/// `plugins.sigrid` in `tauri.conf.json`. Every field is optional. The Android and iOS sides read the same object.
#[derive(Debug, Clone, Default, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase", default, deny_unknown_fields)]
pub struct Config {
    /// Who keeps the page clear of the system's bars and of the keyboard on Android.
    pub insets: InsetsMode,
    /// On a phone, keep the launch screen until the page calls `app_ready` (or `hold_timeout_ms` passes).
    pub hold_first_frame: bool,
    /// How long a held first frame waits for `app_ready`, in milliseconds. Default 3000.
    pub hold_timeout_ms: Option<u32>,
}

/// Who pays the room of the system's bars, of a notch and of the keyboard on Android.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum InsetsMode {
    /// The page is drawn edge to edge, under the bars, and keeps clear of them with `--safe-*`, which the plugin
    /// writes. The keyboard resizes the page.
    #[default]
    Edge,
    /// The native view is padded by the bars, the notch and the keyboard: the page sees no inset at all.
    Padded,
    /// The plugin touches nothing: the app has an owner of its own.
    Off,
}

/// The scheme of the system's bars: `light` is a light page, whose bars carry dark icons.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum BarTheme {
    Light,
    Dark,
}

/// What `set_system_bars` hands to the system, already checked.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct BarStyle {
    pub theme: BarTheme,
    /// The ground behind the bars, an opaque `#rrggbb`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub background: Option<String>,
}

impl BarStyle {
    /// Only a scheme and an opaque `#rrggbb` reach the system: the colour is parsed by the platform afterwards.
    pub fn new(theme: BarTheme, background: Option<String>) -> Result<Self> {
        match background {
            Some(color) if !is_opaque_hex(&color) => Err(Error::InvalidArgument(
                "background must be an opaque #rrggbb colour",
            )),
            background => Ok(Self {
                theme,
                background: background.map(|color| color.to_ascii_lowercase()),
            }),
        }
    }
}

fn is_opaque_hex(color: &str) -> bool {
    color.strip_prefix('#').is_some_and(|digits| {
        digits.len() == 6 && digits.bytes().all(|byte| byte.is_ascii_hexdigit())
    })
}

/// What the page asks to share. At least one of text, link and files.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SharePayload {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub text: Option<String>,
    /// The subject of a mail, the title of the sheet where the system shows one.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    /// Absolute paths of files of the app (its data, cache or documents folders), or `content://` addresses.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub files: Vec<String>,
    /// The type of the files, `type/subtype`. Without it the system reads it from each file.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mime_type: Option<String>,
}

impl SharePayload {
    /// Blank fields are dropped; an empty share, a relative path and a malformed type are refused here, before any
    /// sheet opens.
    pub fn checked(self) -> Result<Self> {
        let kept = |value: Option<String>| value.filter(|text| !text.trim().is_empty());
        let payload = Self {
            text: kept(self.text),
            title: kept(self.title),
            url: kept(self.url),
            files: self.files,
            mime_type: kept(self.mime_type),
        };
        if payload.text.is_none() && payload.url.is_none() && payload.files.is_empty() {
            return Err(Error::InvalidArgument(
                "nothing to share: give text, a link or files",
            ));
        }
        if !payload.files.iter().all(|file| is_shareable_path(file)) {
            return Err(Error::InvalidArgument(
                "a shared file must be an absolute path, a file:// or a content:// address",
            ));
        }
        if payload
            .mime_type
            .as_deref()
            .is_some_and(|mime| !is_mime_type(mime))
        {
            return Err(Error::InvalidArgument("mimeType must be type/subtype"));
        }
        Ok(payload)
    }
}

fn is_shareable_path(file: &str) -> bool {
    let absolute =
        file.starts_with('/') || file.starts_with("file:///") || file.starts_with("content://");
    absolute && !file.split('/').any(|segment| segment == "..")
}

fn is_mime_type(mime: &str) -> bool {
    let token = |part: &str| {
        !part.is_empty()
            && part
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || b"!#$&^_.+*-".contains(&byte))
    };
    matches!(mime.split_once('/'), Some((kind, subtype)) if token(kind) && token(subtype))
}

/// The room the system keeps at each side of the page, in CSS pixels.
#[derive(Debug, Clone, Copy, Default, PartialEq, Deserialize, Serialize)]
pub struct Insets {
    pub top: f64,
    pub right: f64,
    pub bottom: f64,
    pub left: f64,
    /// The height of the on-screen keyboard, 0 while it is closed.
    pub keyboard: f64,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bars_take_only_an_opaque_hex() {
        let style = BarStyle::new(BarTheme::Light, Some("#fFaAbB".into())).unwrap();
        assert_eq!(style.background.as_deref(), Some("#ffaabb"));
        assert_eq!(
            BarStyle::new(BarTheme::Dark, None).unwrap().background,
            None
        );
        for bad in [
            "#fff",
            "ffffff",
            "#+abcde",
            "#11223344",
            "#zzzzzz",
            "red",
            "",
            "#ffffff;",
        ] {
            assert!(
                BarStyle::new(BarTheme::Dark, Some(bad.into())).is_err(),
                "{bad}"
            );
        }
    }

    #[test]
    fn bars_reach_the_phone_as_the_page_wrote_them() {
        let style = BarStyle::new(BarTheme::Dark, Some("#101214".into())).unwrap();
        assert_eq!(
            serde_json::to_value(style).unwrap(),
            serde_json::json!({ "theme": "dark", "background": "#101214" })
        );
        assert!(serde_json::from_str::<BarTheme>("\"system\"").is_err());
    }

    #[test]
    fn a_share_needs_something_and_drops_blanks() {
        assert!(SharePayload::default().checked().is_err());
        assert!(SharePayload {
            text: Some("  ".into()),
            title: Some("Report".into()),
            ..Default::default()
        }
        .checked()
        .is_err());
        let shared = SharePayload {
            text: Some("Read this".into()),
            title: Some(" ".into()),
            ..Default::default()
        }
        .checked()
        .unwrap();
        assert_eq!(shared.title, None);
        assert_eq!(
            serde_json::to_value(shared).unwrap(),
            serde_json::json!({ "text": "Read this" })
        );
    }

    #[test]
    fn a_shared_file_is_absolute_and_stays_in_its_folder() {
        let with = |file: &str| {
            SharePayload {
                files: vec![file.into()],
                ..Default::default()
            }
            .checked()
        };
        for good in [
            "/data/user/0/app/cache/report.pdf",
            "file:///var/mobile/report.pdf",
            "content://media/external/images/1",
        ] {
            assert!(with(good).is_ok(), "{good}");
        }
        for bad in [
            "report.pdf",
            "./report.pdf",
            "/data/app/../../etc/hosts",
            "https://example.com/a.pdf",
            "",
        ] {
            assert!(with(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn a_mime_type_is_type_and_subtype() {
        let with = |mime: &str| {
            SharePayload {
                text: Some("x".into()),
                mime_type: Some(mime.into()),
                ..Default::default()
            }
            .checked()
        };
        for good in [
            "application/pdf",
            "image/svg+xml",
            "image/*",
            "application/vnd.ms-excel",
        ] {
            assert!(with(good).is_ok(), "{good}");
        }
        for bad in [
            "pdf",
            "application/",
            "/pdf",
            "text/plain; charset=utf-8",
            "a/b/c",
            "image/png\n",
        ] {
            assert!(with(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn the_configuration_is_optional_and_strict() {
        assert_eq!(
            serde_json::from_str::<Option<Config>>("null").unwrap(),
            None
        );
        assert_eq!(
            serde_json::from_str::<Config>("{}").unwrap(),
            Config::default()
        );
        let config: Config = serde_json::from_str(
            r#"{ "insets": "padded", "holdFirstFrame": true, "holdTimeoutMs": 1500 }"#,
        )
        .unwrap();
        assert_eq!(
            config,
            Config {
                insets: InsetsMode::Padded,
                hold_first_frame: true,
                hold_timeout_ms: Some(1500)
            }
        );
        assert!(serde_json::from_str::<Config>(r#"{ "insets": "auto" }"#).is_err());
        assert!(serde_json::from_str::<Config>(r#"{ "holdFirstframe": true }"#).is_err());
    }
}
