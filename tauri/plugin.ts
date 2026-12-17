// The names of the toolkit's own native plugin (`tauri-plugin-sigrid`, the crate in `crates/tauri-plugin-sigrid` of
// the toolkit's repository), for the parts of this entry that take a command. With the plugin in the app
// (`.plugin(tauri_plugin_sigrid::init())` and the permission `sigrid:default`) the app writes no native code for them:
// - `systemBars`: the status and navigation bars of a phone take the scheme and the ground of the page;
// - `ready`: the first frame is painted, so a hidden desktop window is shown and a phone's held first frame is let go;
// - `accent`: the system's accent colour as `#rrggbb` (Android 12's wallpaper colours; `null` where it is not known);
// - `share`: the system's share sheet with text, a link and files, answering once it is handed over;
// - `insets`: the room the system's bars, a notch and the keyboard take. On Android the plugin owns them: the page
//   is drawn edge to edge, the keyboard resizes it, and `--safe-top`, `--safe-right`, `--safe-bottom` and
//   `--safe-left` are written on the page by the plugin itself (the toolkit's stylesheet reads them before
//   `env(safe-area-inset-*)`, which an Android webview does not always fill). The page has nothing to call.
// `<TauriNative plugin />` uses the first two. Plain strings: nothing of Tauri is loaded by reading them.

/** The commands of `tauri-plugin-sigrid`, as `invoke` names them. */
export const SIGRID_PLUGIN = {
  systemBars: 'plugin:sigrid|set_system_bars',
  ready: 'plugin:sigrid|app_ready',
  accent: 'plugin:sigrid|get_system_accent',
  share: 'plugin:sigrid|share',
  insets: 'plugin:sigrid|get_insets',
} as const

/** The room the system keeps at each side of the page, in CSS pixels, as `SIGRID_PLUGIN.insets` answers. */
export type NativeInsets = {
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly left: number
  /** The height of the on-screen keyboard, 0 while it is closed. */
  readonly keyboard: number
}
